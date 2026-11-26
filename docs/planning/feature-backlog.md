# Feature Backlog (Queue)

Prioritized, top = next. Built work is in [`feature-history.md`](feature-history.md); the reasons behind each story
(E1-E18) are in [`brainstorming.md`](brainstorming.md).

Each story is TDD-sized: write the named failing JUnit 5 test first, then the code. Controllers
accept and return records only. Numbers marked *(proposed)* need a team decision first.

## MVP

The loop sign up -> Goal -> Drill -> evaluation -> Skill Card works. The MVP is done when it
cannot drain the AI budget, lose a result or get stuck. **All MVP stories are built** (history below).

## Post-MVP

Same list and order as the Confluence page "Feature Backlog" and the Jira epic Post-MVP (TBW-10).
Each Jira story has acceptance criteria.

| # | Feature | Jira |
|---|---------|------|
| 1 | Job Trial: paste a job description, get the technical fit per requirement and overall | TBW-52 |
| 2 | Training Plan: all learn-next topics, ordered by the gap to the Goal | TBW-53 |
| 3 | GitHub on the backend with a token, base levels stored on the account (E14, TDR-007) | TBW-51 |
| 4 | Evaluation queue that survives restarts; server push instead of polling | TBW-55 |
| 5 | Voice answers: speech to text, then graded like written answers | TBW-71 |
| 6 | Resume Report follow-ups: OCR for scanned CVs, Drill suggestions from the CV | TBW-54 |
| 7 | Page tests for Drill and Result with jsdom + Testing Library (their logic is tested in `drillLogic.js`, `drillQueue.js`; TDR-009) | TBW-72 |
| 8 | More prompt-injection tests (`LiveModelInjectionTest`, `LIVE_LLM=true`): more languages, long answers, multi-turn attacks | TBW-56 |
| 9 | Per-session token and cost tracking | TBW-57 |
| 10 | Compare Qwen2.5 with Claude Haiku (interviewer) and Sonnet (evaluator) | TBW-58 |

Done since the MVP (details in [`feature-history.md`](feature-history.md)): the New Drill queue on the server (E15,
TDR-011), nginx waits 300 s (E17), AI settings passed through `docker-compose.yml` (E18), the choice-answer Mid-level
cap (E16, PDR-006).

## Original S1-S9

| Story | State |
|-------|-------|
| S1 Domain entities | done; `AssessmentTemplate` and `QuestionDefinition` are used at runtime (TDR-006 Option C), the other three were dropped |
| S2 Start session | done differently: `POST /api/sessions` takes a technology, not a template |
| S3 Turn limit | done per Drill: 8, 10 or 12 questions + 6 spare turns (S10, S11 merged into it). The screen always uses 10 since PDR-005. The daily limit of 10 Drills (S12) was removed on 2026-11-26; 12 AI requests per user per minute remain |
| S4 Interviewer turn | done |
| S5 Append-only transcript | done for `transcript_entry` (PostgreSQL trigger) |
| S6 Evaluator | done: async, validated JSON, one retry |
| S7 Read result | done differently: `GET /api/sessions/{id}/evaluation` returns `PENDING`, `DONE` or `FAILED` |
| S8 LLM client config | done: environment variables, timeout, 502 on interviewer failure |
| S9 Frontend wiring | done |
