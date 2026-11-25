# Features History (Memory)

Distilled summary of completed features, newest first.

| Date | Feature | Summary |
|------|---------|---------|
| 2026-11-25 | Login rate limiting (E9) | 5 wrong passwords for the same username and address block login for 15 minutes (429), even with the right password; a success clears the count. In memory: a restart resets it; behind nginx the address is the proxy's, so in Docker it works per username. |
| 2026-11-25 | Account journey fixes (S16-S19) | A Pass is its own transcript entry kind (typing "(passed)" is an ordinary answer; the evaluator gets a `passed` flag). Passwords are limited to 72 bytes, not characters. A duplicate sign-up race returns "This username is taken." "Delete my account" (password required) removes the user and, via `AccountDeletedEvent`, all Drills, answers and results; UI on the Skill Card. |
| 2026-11-25 | Injection tests against the real model | `LiveModelInjectionTest` (opt-in, `LIVE_LLM=true`) ran against the FH Qwen2.5-72b: instruction override, prompt extraction, fake closing tag and a begging answer for the evaluator. No leak, no early end; the evaluator gave Beginner / low confidence. |
| 2026-11-25 | Model call outside the transaction (S15) | A turn is three steps: short transaction (check, mark "in flight", read), model call with no connection or lock held, short transaction (re-check, append). A second turn gets 409, a failed call clears the mark, a late answer after leaving the Drill is discarded, a failed start leaves no Drill and does not count for the daily limit. Migration V6. |
| 2026-11-25 | Pass lowers the level + draft rubrics | A Pass is a missing answer: a quarter or more passed caps the level at Mid-level, half or more at Junior (validator + prompt). Every catalog technology has a draft rubric with Junior / Mid-level / Senior expectations; hand-edited rubrics are never overwritten. |
| 2026-11-25 | Retry button + evaluator leak check | Result page shows "Try again" for a `FAILED` evaluation (calls the retry endpoint). The evaluator prompt has a confidentiality rule and marker; a result quoting it fails validation and is retried once. |
| 2026-11-25 | One domain model + abuse protection (S13, S14, S21, S20 mechanism) | TDR-006 Option C: rubric, turn budget and starting scenarios come from `assessment_template` / `question_definition` per technology (`AssessmentTemplateService`); duplicate tables dropped (V5). Candidate text is wrapped as untrusted data, tags and control characters are stripped, prompt leaks are caught, bodies over 16 KB get 413. Stale `PENDING` evaluations fail on startup, a failed one can be retried. |
| 2026-11-25 | Daily Drill limit (S12) | At most 10 Drills per user per UTC day (`InterviewRules.DAILY_DRILL_LIMIT`); the 11th `POST /api/sessions` returns 429 before any model call. Counted from `interview_session.created_at`, no schema change. |
| 2026-11-25 | Choose Drill length | 8, 10 or 12 questions on the Goal page (default 8); `POST /api/sessions` takes an optional `questionCount`, other values get 400. |
| 2026-11-25 | Turn limit per Drill (S10 + S11) | Repeats and "Previous question" share 6 spare turns; after that a message counts as the answer and going back returns 400. No schema change: counted from the transcript. |
| 2026-11-25 | Planning sprint (Steps 1-3) | Edge-case stress test (`brainstorming.md`), MVP/Post-MVP backlog S10-S21, docs synced to the code, TDR-006 proposed. |
| 2026-11-24 | Login, Goal and Drills (PDR-003) | Own accounts with session cookies, server-side Drills on PostgreSQL, interviewer and async evaluator agents, append-only transcript, Skill Card. Covers backlog S2-S9 (some differently). |
| 2026-11-24 | S1 Domain entities | JPA entities + repositories for the 5-entity ER model (package `assessment.repository`), `SessionStatus` enum, H2 in-memory for now. `TranscriptLog` uses an auto-increment id (not UUID) so insertion order is guaranteed. |
| 2026-11-24 | Live AI interview (Qwen2.5) | Hands-on task 1 mini-app: browser chat, backend injects hidden prompt, forwards to Qwen2.5 via `LlmClient`. |
| 2026-11-24 | Topic selection + interview controls | Choose topics (catalog + aliases, max 5) or discovery mode, 4/6/8/10 questions, skip/back, `[REPEAT]` for non-answers. Package-by-feature + ArchUnit rules; 36 backend tests. |
| 2026-11-24 | Superpowers lab | Session service exercise + solution, built TDD (`assessment-superpowers-lab*`). |
| 2026-11-24 | Clickable prototype | React frontend prototype (drill/goal/result pages). |
