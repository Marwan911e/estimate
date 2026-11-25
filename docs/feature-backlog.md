# Feature Backlog (Queue)

Prioritized, top = next. Built work is in `features_history.md`; the reasons behind each story
(E1-E13) are in [`brainstorming.md`](brainstorming.md).

Each story is TDD-sized: write the named failing JUnit 5 test first, then the code. Controllers
accept and return records only. Numbers marked *(proposed)* need a team decision first.

## MVP

The loop sign up -> Goal -> Drill -> evaluation -> Skill Card works. The MVP is done when it
cannot drain the AI budget, lose a result or get stuck.

### Epic C: robust interview and account
- [ ] **S15 Model call outside the transaction** (E6). Read, call the model, then write; a concurrent turn is rejected. Needs a short design first (gate). Test: `aSecondTurnWhileTheModelAnswersIsRejected`.
- [ ] **S16 Typed "(passed)" is an answer** (E7). A Pass is stored as its own entry kind or flag. Test: `typingPassedIsNotAPass`.
- [ ] **S17 Duplicate username race** (E8). The constraint violation returns 400 "This username is taken." Test: `concurrentDuplicateRegistrationReturns400`.
- [ ] **S18 Password byte limit** (E10). Reject passwords over 72 bytes. Test: `passwordOver72BytesIsRejected`.
- [ ] **S19 Delete my account** (E11, TDR-002). Removes the user, Drills, transcripts and results. Test: `deletingAnAccountRemovesAllItsData`.

### Epic D: trustworthy levels
- [ ] **S20 Level rubric per technology, content** (E12). The mechanism is built (TDR-006: `assessment_template.hidden_rubric`, evaluator-only). The team still has to write real rubrics (React first); today every technology uses the default level list.

## Post-MVP
- [ ] Frontend: "Retry" button when the result is `FAILED` (calls `POST /api/sessions/{id}/evaluation/retry`) and show the 429 "daily limit" and 413 messages.
- [ ] Per-user rate limit for turns (a burst of answers); today a Drill is bounded by its turn budget and the daily Drill limit.
- [ ] Template admin: only `AssessmentTemplateService.define/addScenario` exist, no endpoint or UI yet.
- [ ] Leak check on the evaluator's text fields (only the interviewer's reply is checked for the hidden prompt).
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
| S1 Domain entities | done; `AssessmentTemplate` and `QuestionDefinition` are used at runtime (TDR-006 Option C), the other three were dropped |
| S2 Start session | done differently: `POST /api/sessions` takes a technology, not a template |
| S3 Turn limit | done per Drill: 8, 10 or 12 questions + 6 spare turns (S10, S11 merged into it); new Drills are still unlimited (S12) |
| S4 Interviewer turn | done |
| S5 Append-only transcript | done for `transcript_entry` (PostgreSQL trigger) |
| S6 Evaluator | done: async, validated JSON, one retry |
| S7 Read result | done differently: `GET /api/sessions/{id}/evaluation` returns `PENDING`, `DONE` or `FAILED` |
| S8 LLM client config | done: environment variables, timeout, 502 on interviewer failure |
| S9 Frontend wiring | done |
