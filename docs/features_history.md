# Features History (Memory)

Distilled summary of completed features, newest first.

| Date | Feature | Summary |
|------|---------|---------|
| 2026-11-24 | S1 Domain entities | JPA entities + repositories for the 5-entity ER model (package `assessment.repository`), `SessionStatus` enum, H2 in-memory for now. `TranscriptLog` uses an auto-increment id (not UUID) so insertion order is guaranteed. |
| 2026-11-24 | Live AI interview (Qwen2.5) | Hands-on task 1 mini-app: browser chat, backend injects hidden prompt, forwards to Qwen2.5 via `LlmClient`. |
| 2026-11-24 | Topic selection + interview controls | Choose topics (catalog + aliases, max 5) or discovery mode, 4/6/8/10 questions, skip/back, `[REPEAT]` for non-answers. Package-by-feature + ArchUnit rules; 36 backend tests. |
| 2026-11-24 | Superpowers lab | Session service exercise + solution, built TDD (`assessment-superpowers-lab*`). |
| 2026-11-24 | Clickable prototype | React frontend prototype (drill/goal/result pages). |
