# CLAUDE.md – Agent OS for esti*mate*

## Stack
- Backend: Spring Boot 3.4 (Java 21), Maven, JUnit 5 + Mockito – `backend/`
- Frontend: React + Vite – `frontend/`
- Run: `docker compose up -d --build` (app on :8080)
- Backend package root: `com.idse.beta`, package-by-feature: `interview/{web,service}`, `llm`, `hello/web`, `config` (add `repository`/`model` per feature)

## Rules
- DTOs are never entities: controllers accept/return `dto/` types only; map in the service layer.
- Layering: web -> service -> repository. No business logic in controllers. `ArchitectureTest` (ArchUnit) enforces it, incl. no cycles between features.
- LLM access only via `llm.LlmClient`; hidden prompts/rubric stay server-side, never in a DTO.
- TDD: write the failing JUnit 5/Mockito test first, then the implementation.
- Keep changes small and scoped to the current story in `docs/feature-backlog.md`.

## Token discipline (RTK / caveman)
- Command output is condensed by RTK; treat it as complete (`rtk bypass <cmd>` only if unusable).
- Be terse: short answers, no recap of diffs, no restating the request.

## Doc triggers
| When | Update |
|------|--------|
| Starting work | Take top story from `docs/feature-backlog.md` |
| Domain model / layering changes | `docs/architecture.md` (Mermaid) |
| Feature finished | Move story to `docs/features_history.md` (1-3 line summary) |
| Release / merge to main | `docs/changelog.md` |
| Any non-trivial prompt that shaped the design | Append to `docs/ai_logs/architecture_handover.md` |
