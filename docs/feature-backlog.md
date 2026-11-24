# Feature Backlog (Queue)

Prioritized, top = next. Already built (see `features_history.md`): live Qwen2.5 interview mini-app (`/api/interview`, in-browser conversation, `LlmClient`). MVP stories below move it to server-side sessions + persistence. Move to `features_history.md` when done.
Each story is TDD-sized: one failing JUnit 5/Mockito test first, DTOs only at the API.

## MVP
- [ ] **S1 Domain entities** — As a dev, I want JPA entities `AssessmentTemplate`, `QuestionDefinition`, `AssessmentSession`, `TranscriptLog`, `EvaluationScorecard` + repositories, so that the lifecycle is persisted. Acceptance: repository tests save/load each entity; FKs per ER model; `status` is an enum (CREATED, IN_PROGRESS, EVALUATING, COMPLETED).
- [ ] **S2 Start session** — As a candidate, I want `POST /api/sessions` with `templateId` + `candidateId`, so that I get a session and the first question. Acceptance: returns `SessionDto` (no rubric); picks a `QuestionDefinition` of the template; `currentTurn = 0`, status `IN_PROGRESS`.
- [ ] **S3 Turn limit** — As the operator, I want `currentTurn` enforced against `template.maxTurns`, so that LLM loops and budget drain are impossible. Acceptance: turn beyond max → 409; reaching max sets status `EVALUATING`.
- [ ] **S4 Interviewer turn (Agent 1)** — As a candidate, I want `POST /api/sessions/{id}/turn` to answer my message with the next adaptive question. Acceptance: `InterviewService` sends dialogue only (never the rubric) to the LLM client (mocked in tests); both messages appended to `TranscriptLog`; `currentTurn++`.
- [ ] **S5 Append-only transcript** — As an auditor, I want transcript rows immutable, so that evaluation is trustworthy. Acceptance: no update/delete in service or repository API; ordered by insertion.
- [ ] **S6 Evaluator (Agent 2)** — As a hiring manager, I want the full transcript + hidden rubric evaluated once the session ends. Acceptance: `EvaluationService` prompt contains rubric + transcript; JSON parsed into `EvaluationScorecard` (`overallScore`, `rawJsonReport`); invalid JSON → retry once, then status `EVALUATION_FAILED`; session → `COMPLETED`.
- [ ] **S7 Read result** — As a candidate, I want `GET /api/sessions/{id}/result`. Acceptance: 202 while `EVALUATING`, 200 `ScorecardDto` when done; never exposes `hiddenRubric`.
- [ ] **S8 LLM client config** — *Partly done:* `llm.LlmClient` + `OpenAiCompatibleLlmClient` exist. Remaining: confirm env-driven URL/model/key, timeout, error mapping. Acceptance: URL/model/key from `application.yml`; timeout + error mapping to 502.
- [ ] **S9 Frontend wiring** — As a candidate, I want the React UI to use the session endpoints (interview UI already calls `/api/interview`; topic setup, skip/back exist). Migrate to `/api/sessions`. Acceptance: start → chat turns → result page; system prompt/rubric never in the network payload.

## Post-MVP
- [ ] Async evaluation (queue/`@Async`) with polling or SSE.
- [ ] Template admin UI (create/edit topic, rubric, questions).
- [ ] Prompt-injection hardening tests (candidate tries to extract rubric). *Basic `[REPEAT]` off-topic handling exists.*
- [ ] Server-side conversation (ADR-005): today the browser resends the history, so earlier interviewer messages can't be verified.
- [ ] Auth for candidates / hiring managers.
- [ ] Switch models: Interviewer = Claude Haiku, Evaluator = Claude Sonnet.
- [ ] Per-session token/cost tracking.
- [x] ~~Adaptive level selection ported to the backend~~ (topic/discovery modes in `InterviewService`).
