# Architecture Handover – Prompt-as-Code Audit Trail

Log of key prompts and resulting decisions, for the Friday defense. Prompts are summarised in English, not quoted verbatim.

## Entry template
- **Date:**
- **Prompt (summary):**
- **Decision / outcome:**
- **Files touched:**

## 2026-11-24 – Backlog + architecture from course slides
- **Prompt (summary):** Asked the AI to determine the required work from photos of the course slides (ER model, JPA entity table, dual-agent security model, Steps 1-3, Qwen mini-app task) and carry it out.
- **Decision / outcome:** Adopted the 5-entity ER model and dual-agent split (Interviewer never sees rubric; Evaluator gets transcript + rubric, outputs JSON). MVP backlog S1-S9 ordered entities → session → turn limit → agents → result → frontend. Qwen prototype in `qwen-app/` stays as reference; not part of the Spring backend.
- **Files touched:** docs/feature-backlog.md, docs/architecture.md, docs/ai_logs/architecture_handover.md

## 2026-11-24 – Sync docs with merged interview work
- **Prompt (summary):** Asked to redo the slide tasks (Steps 1-3 sprint, dual-agent model, Qwen mini-app task, ER model, JPA entities) against the updated code, after rebasing onto the remote interview commits.
- **Decision / outcome:** Slide content was already captured; updated docs to the current code: interview mini-app + `LlmClient` marked built, S8/S9 narrowed, server-side sessions (ADR-005) added to backlog, package-by-feature + ArchUnit rules in CLAUDE.md, current-backend diagram added.
- **Files touched:** CLAUDE.md, docs/feature-backlog.md, docs/features_history.md, docs/changelog.md, docs/architecture.md, docs/ai_logs/architecture_handover.md

## 2026-11-24 – S1 domain entities
- **Prompt (summary):** Approved starting S1 after the backlog sync.
- **Decision / outcome:** Test-first `@DataJpaTest` for all 5 entities, then entities/repos in `assessment.repository` (ArchUnit-compliant). H2 for now; Postgres driver added, wiring deferred. Deviation from ER slide: `TranscriptLog.id` is `Long` identity so ordering by id = insertion order (random UUIDs would break the append-only ledger order).
- **Files touched:** backend/pom.xml, backend/src/{main,test}/java/com/idse/beta/assessment/repository/*, docs/*

## 2026-11-25 – Steps 1-3 sprint on the merged code
- **Prompt (summary):** Asked to complete the tasks on the slides (Steps 1-3, Qwen mini-app, dual-agent model, ER model, JPA entities) based on the latest updates across all GitLab branches, and to push the results to the appropriate places.
- **Decision / outcome:** Mini-app, dual-agent model and the five entities already existed on `feature/clickable-prototype`. Merged `dev` into it, wrote the edge-case stress test, rewrote the backlog and synced docs. Found that the five slide entities are unused at runtime; changing that is a significant decision, so it is only proposed (TDR-006). No application code changed.
- **Files touched:** CLAUDE.md, README.md, .env.example, docs/*

## 2026-11-25 – One turn limit per Drill
- **Prompt (summary):** After asking whether S10 was necessary, delegated the choice to the AI and asked for a report of the outcome.
- **Decision / outcome:** Merged S10 and S11: 6 spare turns per Drill, shared by repeats and "Previous question", counted from the append-only transcript. A cap per question was rejected because it leaves "Previous question" open. Failed model calls roll back and are not counted; new Drills stay unlimited (S12).
- **Files touched:** backend interview service and tests, docs/*

## 2026-11-25 – Option C, abuse protection, recovery
- **Prompt (summary):** Confirmed the team's choice of Option C and asked to continue, covering tests, prompt injection, persistence, reload/restoration, size limits and clarification limits.
- **Decision / outcome:** TDR-006 Option C implemented. Audit found persistence, reload restoration and the spare-turn cap already in place; added the template service, untrusted-data wrapping, leak check, 16 KB body limit, control-character stripping, stale-evaluation recovery and retry. Real-model injection testing is still open (the fake model only proves what the server sends).
- **Files touched:** backend assessment/interview/evaluation/config + tests, V5 migration, docs/*

## 2026-11-25 – User chooses the Drill length
- **Prompt (summary):** Raised that 6 questions felt too few and asked to let the user choose between 8 and 12 (original prompt in Persian). Clarified: number of questions; options 8, 10, 12.
- **Decision / outcome:** Optional `questionCount` on session start, validated on the server, default 8. No schema change (`question_count` existed). Spare turns stay at 6. Noted the conflict with the persona's "sessions too long" for team review.
- **Files touched:** interview backend and tests, Goal and SignUp pages, API client and test, docs/*
