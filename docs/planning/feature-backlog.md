# Feature Backlog (Queue)

Prioritized, top = next. Built work is in [`feature-history.md`](feature-history.md); the reasons behind each story
(E1-E13) are in [`brainstorming.md`](brainstorming.md).

Each story is TDD-sized: write the named failing JUnit 5 test first, then the code. Controllers
accept and return records only. Numbers marked *(proposed)* need a team decision first.

## MVP

The loop sign up -> Goal -> Drill -> evaluation -> Skill Card works. The MVP is done when it
cannot drain the AI budget, lose a result or get stuck. **All MVP stories are built** (history below).

## Post-MVP
- [ ] Team review of the Design v3 decisions: PDR-005 (fixed 10 questions, technology queue), PDR-006 (choice questions), TDR-007 (GitHub from the browser).
- [ ] Review the AI-written draft rubrics, first the new Product Manager and AI tools ones.
- [ ] GitHub on the backend with a token, store base levels on the account (TDR-007 "revisit when"; E14).
- [x] Store the technology queue of a New Drill on the server (E15, TDR-011).
- [ ] Job Trial backend, Training Plan (screens show mock data).
- [x] Raise the nginx `proxy_read_timeout` above the longest model wait (E17, TDR-008).
- [x] Pass `LLM_INTERVIEWER_MODEL`, `LLM_EVALUATOR_MODEL`, `LLM_TIMEOUT_SECONDS`, `MODEL_CALLS_PER_MINUTE` through `docker-compose.yml` (E18).
- [x] Enforce the choice-answer Mid-level cap in `EvaluationValidator` (E16, PDR-006).
- [ ] Team decision on an Author entry point for assessments and rubrics (PDR-009, Proposed).
- [ ] Page tests for Drill and Result (TDR-009). Their logic is tested since 2026-11-26 (`drillLogic.js`: level vs Goal, repeated questions; `drillQueue.js`); rendering and clicks need a DOM test setup (jsdom + Testing Library), still open.
- [ ] Resume Report follow-ups: untick claims or hide contact details before sending (not wanted for now), OCR for scanned CVs, CV-based Drill suggestions on the Skill Card.
- [ ] Evaluation queue that survives restarts; server push instead of polling.
- [ ] Grow the prompt-injection test set (`LiveModelInjectionTest` has 4 cases, run with `LIVE_LLM=true`): more languages, longer answers, multi-turn attacks.
- [ ] Per-session token and cost tracking.
- [ ] Compare Qwen2.5 with Claude Haiku (interviewer) and Sonnet (evaluator).

## Original S1-S9

| Story | State |
|-------|-------|
| S1 Domain entities | done; `AssessmentTemplate` and `QuestionDefinition` are used at runtime (TDR-006 Option C), the other three were dropped |
| S2 Start session | done differently: `POST /api/sessions` takes a technology, not a template |
| S3 Turn limit | done per Drill: 8, 10 or 12 questions + 6 spare turns (S10, S11 merged into it); 10 Drills per day (S12). The screen always uses 10 since PDR-005 |
| S4 Interviewer turn | done |
| S5 Append-only transcript | done for `transcript_entry` (PostgreSQL trigger) |
| S6 Evaluator | done: async, validated JSON, one retry |
| S7 Read result | done differently: `GET /api/sessions/{id}/evaluation` returns `PENDING`, `DONE` or `FAILED` |
| S8 LLM client config | done: environment variables, timeout, 502 on interviewer failure |
| S9 Frontend wiring | done |
