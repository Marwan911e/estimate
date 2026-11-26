# TDR-005: AI interview backend — server-side quiz sessions, usage limits, validated results

- **Status:** Proposed (waiting for approval)
- **Date:** 2026-11-23
- **Deciders:** recommended by Claude; to be approved by the team (see the question page)
- **Related concepts:** [Prompt injection and untrusted input](../../learning/SECURITY_ENGINEERING.md), [Backend layers](../../learning/BACKEND_ENGINEERING.md)

## Context

The project concept (Nov 22, 2026) describes a thin backend that keeps the LLM API key, builds the
system prompt from `base + category + mode` text files, forwards the conversation, and "enforces
the cap, not only the prompt". The concept also says the backend is stateless, with no accounts and
no database.

**The team has since decided to use a database and a login** ([TDR-002](TDR-002-database-selection.md),
[TDR-003](TDR-003-authentication-strategy.md)). That changes this ADR: quiz sessions no longer have
to live in the browser.

The team also plans to use the **AI service of FH Dortmund** instead of `gpt-6-luna`, and has
confirmed that it **offers an API**: a vLLM server with an OpenAI-compatible
`/v1/chat/completions` endpoint, an API key, and two models (`qwen2.5-72b` and
`qwen2.5-coder-32b`). The address is on the FH's **internal network**, so it is probably reachable
only from the campus network or the FH VPN (not checked yet). Its limits are not known yet.

Two facts still make this harder than "forward the request":

- Each request costs money or quota, so the AI endpoint must not be open to everyone.
- The browser must not decide how many questions a quiz has.

## Problem

How does the backend enforce the question limit, protect the AI quota and the key, and make sure
the result JSON is usable?

## Alternatives considered

### Where the quiz state lives
- **Server-side quiz sessions in PostgreSQL (recommended).** The backend stores the conversation and
  the question count for each quiz, owned by the logged-in user. It counts questions itself and
  asks the model for the final result at the cap. The browser only sends the new answer.
  Cost: the backend is no longer stateless, which the concept assumed.
- **Signed state kept in the browser.** The backend returns the state with a signature and checks it
  on every request. This keeps the backend stateless, and it is the right choice if accounts and the
  database are ever dropped. Cost: a signing key and a signer to maintain, and no resume on
  another device.
- **Trust the browser.** Simple, but anyone can send a shortened conversation to cheat.

### Protecting the AI quota
- Limits per user (quizzes per day), a rate limit per IP on login and registration, maximum answer
  length and conversation size, and a spending or quota limit at the provider. None of them is
  enough alone. A login makes abuse easier to limit and to block.

### Where the API key lives
- An environment variable, loaded from a gitignored `.env` locally and in Docker Compose. Never in
  the frontend and never in Git. A masked GitLab CI variable only if CI needs it. If the key is
  personal, it must not go into shared files.

### Handling the model's result
- **Trust it.** Simple, but a malformed reply breaks the feedback page.
- **Validate against a schema, retry once, then show a clear error (recommended).**

### Talking to the provider
- **Call it directly.** Simplest.
- **Behind an interface (recommended).** Switching from one provider to another, or using a fake
  model in tests, changes one class. Automated tests never call the real AI.

## Decision (proposed)

1. Quiz sessions are stored **server-side in PostgreSQL** and belong to the logged-in user. The
   backend counts questions and asks the model for the final result when the mode's cap is reached.
2. **Usage limits:** a daily quiz limit per user, a rate limit per IP on login and registration,
   maximum answer length and conversation size, and a quota limit at the provider.
3. The **API key is an environment variable** only.
4. The result JSON is **validated against a schema**. On failure, retry once, then return a clear
   error. The validated result is stored with the quiz session.
5. The AI provider sits **behind an interface**. The first implementation targets the FH Dortmund AI
   through its OpenAI-compatible chat completions API. The address, the key and the model name are
   configuration (environment variables), never code. A fake implementation is used in tests.
6. Prompt files are versioned in the repo, and prompt changes go through an MR.

## Advantages

- The question limit cannot be bypassed by changing the browser.
- A user can resume a quiz after a reload or on another device.
- Abuse is limited per user, and a misbehaving account can be blocked.
- A broken model reply does not break the feedback page.
- Tests are fast, free and repeatable.

## Disadvantages

- The backend is no longer stateless as the concept said. It depends on the database for every
  quiz request.
- The database holds the answers users typed, which are personal data. They need a deletion
  path (see the question page).
- More code than "forward the request": sessions, an interface, a validator and limits.
- The FH Dortmund AI runs on the FH's internal network, so the backend (and any demo) must be able
  to reach it, probably from the campus or the VPN. Its limits are unknown, and an open model may
  return malformed JSON more often than a commercial one, so validation and one retry matter.
- The API key is shared, so it must never be committed. Each developer keeps it in their own `.env`.

## Consequences

- New backend classes: a quiz session service and repository, a prompt builder, an LLM client
  interface with a real and a fake implementation, a result validator, and limits, in `service/`,
  `repository/` and `config/`.
- Tables for users, quiz sessions (with the conversation) and results. The exact model is not
  designed yet.
- Docker Compose and the README document the required environment variables (AI key, database
  credentials).
- The result JSON schema is a shared contract between the prompts, the backend and the frontend. It
  should be written down before any of them are built.
- Every strength and gap in a result must cite one of the user's answers, and the validator
  checks it (see [PDR-001](../product/PDR-001-cv-input.md)). Proposed extensions: "learn next"
  items in [PDR-003](../product/PDR-003-goal-and-drills.md) and claim verdicts in
  [PDR-004](../product/PDR-004-resume-report.md) cite answers too.

## Open questions

- FH Dortmund AI: whether it is reachable from outside the campus network (VPN), its limits
  (requests per minute, parallel users), and who may use the shared key.
- Which model: `qwen2.5-72b` (general, proposed for judging answers) or `qwen2.5-coder-32b`. Test
  both with sample answers.
- Whether the server can force valid JSON (vLLM supports structured output), which would make
  the result validation easier.
- Streaming the model's reply or waiting for the full answer.
- How to check that the same answers give the same level.
- The maximum wait for the next question.
- Whether answers are deleted with the account, and after how long.

## Revisit when

- The database or login is dropped from the first release. Then use signed browser-side state
  (the second option above).
- The FH Dortmund AI turns out to be too limited or unavailable outside the campus. Then another
  provider is needed, which is the reason for the interface.
- Quizzes are slow because of database round trips. Then consider caching the conversation.

## Implementation status (2026-11-24)

Built so far (this ADR is still Proposed):

- **Server-side Drills in PostgreSQL**, owned by the logged-in user, with an **append-only
  transcript** ("Previous question" appends a BACK entry instead of editing history).
- **Dual-agent model:** the *interviewer* agent only sees the dialogue and how to ask; the
  *evaluator* agent gets the full transcript and the hidden rubric, runs asynchronously after the
  last answer, and returns JSON. The UI polls `GET /api/sessions/{id}/evaluation`.
- **Validated results:** `EvaluationValidator` checks levels, confidence, citations, Pass rules;
  one retry with the list of problems, then FAILED.
- **Provider behind `LlmClient`**, configured by environment variables (`LLM_*`); tests use a fake.
- **Prompt-injection defenses:** answers are data in the prompts, messages that are not answers
  are not counted (REPEAT), the browser cannot send system messages, technologies must come from
  the catalog, prompts never reach the browser.

Not built yet: daily Drill limits per user, rate limits on login and API, a quota limit at the
provider, and re-running evaluations that were PENDING during a backend restart.

## Implementation status (2026-11-26)

Since the first status, most of the list above is built (this ADR is still Proposed):

- **Usage limits:** 10 Drills per user per UTC day (429 before any model call); 3 Resume Reports
  per user per day; **12 model-calling requests per user per minute** (`ModelCallLimiter`,
  `MODEL_CALLS_PER_MINUTE`); a turn budget per Drill (questions + 6 spare turns, at most 2 repeats
  per question); bodies over 16 KB get 413 (3 MB for a CV upload).
- **Login rate limit:** see [TDR-003](TDR-003-authentication-strategy.md).
- **Recovery:** evaluations left `PENDING` by a restart are marked `FAILED` on startup, and a failed
  evaluation can be retried from the Result page.
- **Model call outside the transaction:** a turn is a short transaction, the model call with no
  lock held, then a second short transaction; a parallel turn gets 409 (migration V6).
- **Interview quality found with the real model:** wrong answers count as answers; near-duplicate
  questions are retried once; the server names the next difficulty and, since 2026-11-26, which
  questions are multiple choice ([PDR-006](../product/PDR-006-choice-questions.md)). When the
  candidate asks what a question means, the server makes sure it is asked again in different words.
- **Prompt-injection tests against the real model** (`LiveModelInjectionTest`, opt-in with
  `LIVE_LLM=true`): no leak, no early end.

Still not built: a quota limit at the provider, per-session token and cost tracking, and an
evaluation queue that survives restarts (a restart fails the evaluation; the user retries).
