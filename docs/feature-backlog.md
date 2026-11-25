# Feature Backlog (Queue)

Prioritized, top = next. Built work is in `features_history.md`; the reasons behind each story
(E1-E13) are in [`brainstorming.md`](brainstorming.md).

Each story is TDD-sized: write the named failing JUnit 5 test first, then the code. Controllers
accept and return records only. Numbers marked *(proposed)* need a team decision first.

## MVP

The loop sign up -> Goal -> Drill -> evaluation -> Skill Card works. The MVP is done when it
cannot drain the AI budget, lose a result or get stuck.

### Epic A: cost and loop control
- [ ] **S10 Cap non-answers** (E1). After 2 *(proposed)* repeats of one question, the next message counts as the answer. Test: `thirdNonAnswerCountsAsTheAnswer`.
- [ ] **S11 Cap "Previous question"** (E2). At most 3 *(proposed)* per Drill, then 400. Test: `backBeyondTheLimitIsRejected`.
- [ ] **S12 Daily Drill limit** (E3). At most 10 *(proposed)* Drills per user per day, then 429. Test: `startingBeyondTheDailyLimitIsRejectedWithoutAModelCall`.

### Epic B: results are never lost
- [ ] **S13 Recover stale evaluations** (E4). On startup, `PENDING` results older than 10 minutes become `FAILED`. Test: `stalePendingEvaluationsAreMarkedFailed`.
- [ ] **S14 Retry a failed evaluation** (E5). `POST /api/sessions/{id}/evaluation/retry`, owner only, from the stored transcript. Test: `aFailedEvaluationCanBeRetriedByItsOwnerOnly`.

### Epic C: robust interview and account
- [ ] **S15 Model call outside the transaction** (E6). Read, call the model, then write; a concurrent turn is rejected. Needs a short design first (gate). Test: `aSecondTurnWhileTheModelAnswersIsRejected`.
- [ ] **S16 Typed "(passed)" is an answer** (E7). A Pass is stored as its own entry kind or flag. Test: `typingPassedIsNotAPass`.
- [ ] **S17 Duplicate username race** (E8). The constraint violation returns 400 "This username is taken." Test: `concurrentDuplicateRegistrationReturns400`.
- [ ] **S18 Password byte limit** (E10). Reject passwords over 72 bytes. Test: `passwordOver72BytesIsRejected`.
- [ ] **S19 Delete my account** (E11, TDR-002). Removes the user, Drills, transcripts and results. Test: `deletingAnAccountRemovesAllItsData`.

### Epic D: trustworthy levels
- [ ] **S20 Level rubric per technology** (E12). Team writes it (React first); the evaluator prompt includes only the drilled technology's rubric. Test: `evaluatorPromptContainsTheTechnologyRubricAndTheInterviewerPromptDoesNot`.
- [ ] **S21 One domain model** (E13). Blocked on [TDR-006](decisions/technical/TDR-006-domain-model.md). Test: depends on the chosen option.

## Post-MVP
- [ ] Login rate limiting (E9).
- [ ] Resume Report (PDR-004), GitHub suggestions, Job Trial, Training Plan (screens show mock data).
- [ ] Template admin UI (topic, rubric, questions).
- [ ] Evaluation queue that survives restarts; server push instead of polling.
- [ ] Prompt-injection test set run against the real model.
- [ ] Per-session token and cost tracking.
- [ ] Automatic deletion of old answers (retention period open in TDR-002).
- [ ] Test the PostgreSQL append-only trigger in CI (tests run on H2).
- [ ] Compare Qwen2.5 with Claude Haiku (interviewer) and Sonnet (evaluator).

## Original S1-S9

| Story | State |
|-------|-------|
| S1 Domain entities | done, unused at runtime (S21) |
| S2 Start session | done differently: `POST /api/sessions` takes a technology, not a template |
| S3 Turn limit | partly: fixed 6 questions; the open loops are S10-S12 |
| S4 Interviewer turn | done |
| S5 Append-only transcript | done for `transcript_entry` (PostgreSQL trigger) |
| S6 Evaluator | done: async, validated JSON, one retry |
| S7 Read result | done differently: `GET /api/sessions/{id}/evaluation` returns `PENDING`, `DONE` or `FAILED` |
| S8 LLM client config | done: environment variables, timeout, 502 on interviewer failure |
| S9 Frontend wiring | done |
