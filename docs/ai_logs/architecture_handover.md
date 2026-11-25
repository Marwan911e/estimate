# Architecture Handover – Prompt-as-Code Audit Trail

Log of key prompts and resulting decisions, for the Friday defense.

## Entry template
- **Date:**
- **Prompt:**
- **Decision / outcome:**
- **Files touched:**

## 2026-11-24 – Backlog + architecture from course slides
- **Prompt:** "what should we do exactly? do it" (photos of ER model, JPA entity table, dual-agent security model, Steps 1-3, Qwen mini-app task)
- **Decision / outcome:** Adopted the 5-entity ER model and dual-agent split (Interviewer never sees rubric; Evaluator gets transcript + rubric, outputs JSON). MVP backlog S1-S9 ordered entities → session → turn limit → agents → result → frontend. Qwen prototype in `qwen-app/` stays as reference; not part of the Spring backend.
- **Files touched:** docs/feature-backlog.md, docs/architecture.md, docs/ai_logs/architecture_handover.md

## 2026-11-24 – Sync docs with merged interview work
- **Prompt:** "now do these based on updated" (photos of Steps 1-3 sprint slide, dual-agent model, Qwen mini-app task, ER model, JPA entities) after rebasing onto the remote interview commits.
- **Decision / outcome:** Slide content was already captured; updated docs to the current code: interview mini-app + `LlmClient` marked built, S8/S9 narrowed, server-side sessions (ADR-005) added to backlog, package-by-feature + ArchUnit rules in CLAUDE.md, current-backend diagram added.
- **Files touched:** CLAUDE.md, docs/feature-backlog.md, docs/features_history.md, docs/changelog.md, docs/architecture.md, docs/ai_logs/architecture_handover.md

## 2026-11-24 – S1 domain entities
- **Prompt:** "yes" (start S1 after backlog sync).
- **Decision / outcome:** Test-first `@DataJpaTest` for all 5 entities, then entities/repos in `assessment.repository` (ArchUnit-compliant). H2 for now; Postgres driver added, wiring deferred. Deviation from ER slide: `TranscriptLog.id` is `Long` identity so ordering by id = insertion order (random UUIDs would break the append-only ledger order).
- **Files touched:** backend/pom.xml, backend/src/{main,test}/java/com/idse/beta/assessment/repository/*, docs/*

## 2026-11-25 – Steps 1-3 sprint on the merged code
- **Prompt:** "based on the latest updates on the gitlab (all branches), do these tasks and then push them to gitlab in their right place." (photos of the Steps 1-3 slide, Qwen mini-app task, dual-agent model, ER model, JPA entities)
- **Decision / outcome:** Mini-app, dual-agent model and the five entities already existed on `feature/clickable-prototype`. Merged `dev` into it, wrote the edge-case stress test, rewrote the backlog and synced docs. Found that the five slide entities are unused at runtime; changing that is a significant decision, so it is only proposed (TDR-006). No application code changed.
- **Files touched:** CLAUDE.md, README.md, .env.example, docs/*

## 2026-11-25 – One turn limit per Drill
- **Prompt:** "do what you think is the best option and tell me what happened afterwards" (after asking whether S10 was necessary).
- **Decision / outcome:** Merged S10 and S11: 6 spare turns per Drill, shared by repeats and "Previous question", counted from the append-only transcript. A cap per question was rejected because it leaves "Previous question" open. Failed model calls roll back and are not counted; new Drills stay unlimited (S12).
- **Files touched:** backend interview service and tests, docs/*

## 2026-11-25 – Option C, abuse protection, recovery
- **Prompt:** "Yes we chose option C. Keep going." plus: tests, prompt injection, persistence, reload/restoration, size limits, clarification limits.
- **Decision / outcome:** TDR-006 Option C implemented. Audit found persistence, reload restoration and the spare-turn cap already in place; added the template service, untrusted-data wrapping, leak check, 16 KB body limit, control-character stripping, stale-evaluation recovery and retry. Real-model injection testing is still open (the fake model only proves what the server sends).
- **Files touched:** backend assessment/interview/evaluation/config + tests, V5 migration, docs/*
## 2026-11-25 – User chooses the Drill length
- **Prompt:** "احساس میکنم ۶ کمه، یه کاری کن بین ۸ و ۱۲ انتخاب کنه کاربر" (6 feels too few; let the user choose between 8 and 12). Clarified: number of questions; options 8, 10, 12.
- **Decision / outcome:** Optional `questionCount` on session start, validated on the server, default 8. No schema change (`question_count` existed). Spare turns stay at 6. Noted the conflict with the persona's "sessions too long" for team review.
- **Files touched:** interview backend and tests, Goal and SignUp pages, API client and test, docs/*
