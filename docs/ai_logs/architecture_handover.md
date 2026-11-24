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
