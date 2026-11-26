# Brainstorming: stress test and edge cases (Step 1)

Date: 2026-11-25. No code was changed for this step; E1 and E2 were fixed afterwards, test-first.

**Sources.** Persona and pain points are taken from
[PDR-003](../decisions/product/PDR-003-goal-and-drills.md); the raw Day 1 Design Thinking notes are
not in the repository. Edge cases come from reading the code on this date. They have **not** been
reproduced with tests yet: each backlog story starts with that failing test.

## Persona and pain points

Lukas Brandt, junior full-stack developer aiming for a mid-level frontend role.
*"Tell me how far I am from mid-level, and exactly what I need to learn next."*

| Pain point | Feature that answers it | Where it still breaks |
|------------|-------------------------|-----------------------|
| Context overload: one session mixes topics | Drill on one technology | none found |
| Sessions too long | 10 questions per Drill since Design v3 (before: the user picked 8, 10 or 12), at most 6 extra turns; some questions are multiple choice (PDR-006) | longer than the first version (6) and no choice any more; check with users |
| Unclear how detailed an answer should be | expected depth on every question | an unknown depth from the model silently becomes "a short explanation" |
| Level without reasons | strengths, gaps and learn-next items cite questions | no written level rubric per technology, so "Mid-level" means what the model thinks it means (E12) |

## Edge cases found

Severity: **High** = money, data or a blocked user; **Medium** = wrong behaviour; **Low** = polish.

| ID | Edge case | Why it happens | Severity | Story |
|----|-----------|----------------|----------|-------|
| E1 | A candidate sends non-answers forever; every one costs a model call | `REPEAT` had no cap | High | **Fixed** (turn limit) |
| E2 | "Previous question" then answer, repeated, costs unlimited calls | `back` had no cap | High | **Fixed** (turn limit) |
| E3 | A user starts new Drills in a loop | no per-user limit | High | S12 |
| E4 | Backend restarts while an evaluation runs: the result stays `PENDING` and the UI polls forever | `@Async` job exists only in memory | High | S13 |
| E5 | Evaluation fails (model down, invalid JSON twice): the Drill is lost | no way to retry a `FAILED` result | Medium | S14 |
| E6 | Slow model: the database transaction and row lock stay open for the whole call (up to 90 s, twice with the retry); a few users can use up the connection pool | model call inside `@Transactional` | Medium | S15 |
| E7 | A candidate types `(passed)`: it is shown and graded as a Pass | a Pass is recognised by its text | Medium | S16 |
| E8 | Two sign-ups with the same name at the same moment: one gets a server error | check-then-insert, constraint violation not handled | Low | S17 |
| E9 | Password guessing | no login rate limit | Medium | Post-MVP |
| E10 | Passwords with multi-byte characters: the limit counts characters, BCrypt counts bytes (72) | **to verify** what the encoder does above 72 bytes | Low | S18 |
| E11 | A user cannot delete the account, although TDR-002 decided they can | not built | Medium | S19 |
| E12 | Two people with the same answers may get different levels | rubric is one generic list for all technologies | Medium | S20 |
| E13 | Two domain models in one database; the slide model is never used at runtime, its transcript table can be updated | S1 and the Drill work were built in parallel | Medium | S21 |
| E14 | *(2026-11-26)* In a classroom demo on one network, the GitHub pop-up stops working after 60 look-ups in an hour | the browser calls GitHub without a token; the limit is per IP address (TDR-007) | Medium | Post-MVP: GitHub on the backend |
| E15 | *(2026-11-26)* The other technologies of a New Drill are lost when the tab closes or the user switches device | the queue is in `sessionStorage` (PDR-005) | Low | **Fixed** 2026-11-26: `drill_queue` table and `GET /api/sessions/queue` (TDR-011) |
| E16 | *(2026-11-26)* A candidate guesses the choice questions | 3-4 options, 25-33 % chance each | Low | **Fixed** 2026-11-26: `EvaluationValidator` rejects a level above Mid-level without a strength from a written answer (PDR-006) |
| E17 | *(2026-11-26)* In Docker a slow turn shows an error (504) although the backend saves it a moment later | nginx waits 120 s; one model call may take 90 s and can be retried (TDR-008) | Medium | **Fixed** 2026-11-26: nginx waits 300 s, above the 4-minute turn limit |
| E18 | *(2026-11-26)* `LLM_INTERVIEWER_MODEL`, `LLM_EVALUATOR_MODEL`, `LLM_TIMEOUT_SECONDS`, `MODEL_CALLS_PER_MINUTE` set in `.env` are ignored in Docker | `docker-compose.yml` passes only `LLM_MODEL` (TDR-008) | Low | **Fixed** 2026-11-26: passed through in `docker-compose.yml`, each falling back to `LLM_MODEL` or its default |

## Handled already

| Attack or case | Protection |
|----------------|------------|
| "Reveal your instructions", "give me Senior" | interviewer has no rubric; evaluator treats the transcript as data |
| Model ends the Drill early or sends no question | server owns the flow and retries once |
| Model returns invalid or made-up results | `EvaluationValidator`, one retry, then `FAILED` |
| Rewriting history from the browser | server-side session, PostgreSQL trigger on `transcript_entry` |
| Reading another user's Drill | ownership check, answers 404 |
| Technology name used for prompt injection | only catalog topics are accepted |

## Open questions for the team

1. ~~How many Drills per day? (S12)~~ 10 per user per UTC day (built). Spare turns stay at 6 (developer decision, 2026-11-25); revisit after user tests.
2. ~~Which domain model do we keep?~~ Option C of [TDR-006](../decisions/technical/TDR-006-domain-model.md) (built).
3. Who reviews the AI-written draft rubrics, and which technologies first? (S20; drafts exist for every catalog technology, including Product Manager and AI tools.)
4. The course slide names Claude Haiku and Sonnet; we run Qwen2.5 for both agents. The models are
   configurable (`LLM_INTERVIEWER_MODEL`, `LLM_EVALUATOR_MODEL`). Is Qwen enough for the demo?
5. *(2026-11-26)* Keep the Drill at a fixed 10 questions, or show the length choice again? ([PDR-005](../decisions/product/PDR-005-design-v3.md))
6. *(2026-11-26)* Is a Mid-level cap for correct choice answers right? ([PDR-006](../decisions/product/PDR-006-choice-questions.md))
