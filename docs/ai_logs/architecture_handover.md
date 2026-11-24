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
