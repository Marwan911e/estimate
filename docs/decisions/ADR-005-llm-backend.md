# ADR-005: AI interview backend — signed state, usage limits, validated results

- **Status:** Proposed (waiting for approval)
- **Date:** 2026-11-23
- **Deciders:** recommended by Claude; to be approved by the team (questions q05 to q13 on the question page)
- **Related concepts:** [Prompt injection and untrusted input](../learning/SECURITY_ENGINEERING.md), [Backend layers](../learning/BACKEND_ENGINEERING.md)

## Context

The project concept (Nov 22, 2026) describes a thin, stateless Spring Boot backend. It keeps the
LLM API key, builds the system prompt from `base + category + mode` text files, forwards the
conversation, and "enforces the cap, not only the prompt". There are no accounts and no database.
The model returns the final result as JSON, and the frontend renders it.

Two facts make this harder than it looks:

- A stateless backend only sees what the browser sends. The browser could send a shortened
  conversation to get more questions.
- `/api` is public and each request costs money, so anyone who finds it can spend our budget.

## Problem

How does the backend enforce the question limit, protect the API budget and the key, and make
sure the result JSON is usable, while staying stateless and simple?

## Alternatives considered

### Enforcing the question cap
- **Trust the browser.** Simple, but anyone can cheat by sending a shortened conversation.
- **Sign the quiz state with a server key (recommended).** The backend returns the state (mode,
  question count, history hash) with a signature. The browser sends it back with each answer and
  the backend verifies it. Tamper-proof and still stateless. Cost: a small signing component.
- **Keep sessions in server memory.** Easy to check, but not stateless, and lost on restart.

### Protecting the API budget
- A rate limit per IP and per signed session, limits on answer length and conversation size, and a
  spending cap in the provider's dashboard. None of the three is enough alone.

### Where the API key lives
- An environment variable, loaded from a gitignored `.env` locally and in Docker Compose. Never in
  the frontend and never in Git. A masked GitLab CI variable only if CI needs it.

### Handling the model's result
- **Trust it.** Simple, but a malformed reply breaks the feedback page.
- **Validate against a schema, retry once, then show a clear error (recommended).**

### Talking to the provider
- **Call it directly.** Simplest.
- **Behind an interface (recommended).** Switching models or using a fake model in tests changes
  one class. Automated tests never call the paid API.

## Decision (proposed)

1. The backend **signs the quiz state** and checks the signature on every request. It counts
   questions itself and asks the model for the final result when the mode's cap is reached.
2. **Three limits protect the budget:** a rate limit per IP and session, maximum answer length and
   conversation size, and a spending cap at the provider.
3. The **API key is an environment variable** only.
4. The result JSON is **validated against a schema**. On failure, retry once, then return a clear
   error.
5. The provider sits **behind an interface**, with a fake implementation for tests.
6. Prompt files are versioned in the repo, and prompt changes go through an MR.

## Advantages

- The question limit holds even if the browser is modified.
- The backend stays stateless: no database, no session store, and it restarts cleanly.
- A broken model reply doesn't break the feedback page.
- Tests are fast, free and repeatable.

## Disadvantages

- A signing key to generate, store and rotate, and a few extra lines of code.
- Rate limiting by IP is imperfect: users behind a shared network share a limit.
- Validation and a retry add latency to the rare failing request.
- More code than "forward the request": an interface, a validator and a signer.

## Consequences

- New backend classes: a prompt builder, an LLM client interface with a real and a fake
  implementation, a state signer, a result validator and a rate limiter, in `service/` and `config/`.
- Docker Compose and the README document the required environment variables (API key, signing key).
- The result JSON schema is a shared contract between the prompts, the backend and the frontend. It
  should be written down before any of them are built.
- Every strength and gap in a result must cite one of the user's answers, and the validator
  checks it (see [ADR-006](ADR-006-cv-input.md)).

## Open questions

- Streaming the model's reply or waiting for the full answer (q11).
- How to check that the same answers give the same level (q10).
- Who pays for the API and the monthly budget (q13).
- The maximum wait for the next question (p02).

## Revisit when

- Users are behind shared networks and are blocked by the IP limit. Then limit by signed session
  only.
- Accounts or saved history are added. Then server-side sessions may be simpler than signed state.
- Cost grows beyond the budget. Then add caching or cheaper models for early questions.
