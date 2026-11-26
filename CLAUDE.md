# CLAUDE.md

Team Beta project **estimate** (university IDSE course, 5 developers).

## Stack

- `backend/` Spring Boot 3.4 on Java 21, Maven. Package-by-feature under `com.idse.beta`
  (TDR-001 amendment): `account`, `interview`, `evaluation`, `resume`, `skillcard`, `llm`, `hello`, each with
  `web/` → `service/` → `repository/`; shared setup in `config/`. PostgreSQL + Flyway (`db/migration`).
  `assessment` holds the blueprint per technology (TDR-006): hidden rubric (evaluator only), turn budget, starting scenarios.
- Dual-agent model: the interviewer never gets the rubric; the evaluator runs async on the full
  transcript and returns validated JSON. Both use Qwen2.5 (`LLM_*` in `.env`).
- `frontend/` React 19 + Vite. `src/api/` (backend calls), `components/`, `pages/`, `styles/`,
  `constants/` (shared values such as levels), `data/mock.js` (mock screens only, e.g. Job Trial).
- Frontend calls the backend through a same-origin `/api` path: the Vite dev proxy
  (`vite.config.js`) and nginx in Docker (`frontend/nginx.conf`) forward it to port 8080.
- Docker Compose for the full app, GitLab CI (`.gitlab-ci.yml`) is the quality gate: hygiene, zero-warning lint, tests with
  coverage minimums, build, `mvn verify` (see `docs/process/QUALITY_GATE.md`).

## Commands

```
cd backend  && mvn spring-boot:run          # needs JAVA_HOME = JDK 21
cd backend  && mvn verify                   # tests + jar
cd frontend && npm run dev                  # http://localhost:5173
cd frontend && npm run lint && npm test && npm run build
docker compose up -d --build                # full app on http://localhost:8080
```

## Git

- `dev` is the integration branch, `main` is stable. Work on feature branches, merge via MR.
- Structural changes (renames, moved folders, shared config) affect everyone: announce them
  and go through an MR, never straight to `dev`.

## How the AI works on this project

This project follows the human-in-the-loop engineering system below. In short:

- **Default mode is Mentor Mode.** The developer switches with `/mentor-mode`,
  `/challenge-mode` or `/execution-mode`; the mode lasts for the session.
- **Decision gate:** for significant features or architecture choices, investigate, present
  options with trade-offs and a recommendation, and wait for approval before implementing.
  Bug fixes and routine work need only a short heads-up. Never stop for trivial choices.
- **ADRs:** record important decisions using `docs/decisions/TEMPLATE.md`: technical ones (how
  we build it) in `docs/decisions/technical/`, product ones (what the app does for the user) in
  `docs/decisions/product/`. Each folder has its own numbering: `TDR-NNN` for technical,
  `PDR-NNN` for product. Add each ADR to the matching table in `docs/decisions/README.md`.
  Never write an ADR as "Accepted" unless the developer approved the decision; open questions
  stay "Proposed".
- **Knowledge base:** when a decision introduces a concept, add or update the entry in the
  matching `docs/learning/*.md` file and link the ADR. Record real lessons and corrected
  misconceptions in `docs/learning/ENGINEERING_LESSONS.md`. Teach a topic only when the
  project needs it.
- **Definition of done** for a major feature includes tests passing, security reviewed,
  docs/ADRs updated and the developer able to explain the main components.
- Never fabricate verification. Say exactly what was run and what was not.

Full rules:

@docs/process/HUMAN_IN_THE_LOOP.md

## Rules

- DTOs are never entities: controllers accept and return records from their `web/` package; map in the
  service layer.
- Layering: web -> service -> repository. No business logic in controllers. `ArchitectureTest`
  (ArchUnit) enforces it, including no cycles between features.
- LLM access only via `llm.LlmClient`; hidden prompts and the rubric stay server-side, never in a DTO.
- TDD: write the failing JUnit 5/Mockito test first, then the implementation.
- Keep changes small and scoped to the current story in `docs/planning/feature-backlog.md`.

## Token discipline (RTK / caveman)

- Command output is condensed by RTK; treat it as complete (`rtk bypass <cmd>` only if unusable).
- Be terse: short answers, no recap of diffs, no restating the request.

## Doc triggers

| When | Update |
|------|--------|
| Starting work | Take top story from `docs/planning/feature-backlog.md` |
| New edge case or risk found | Add it to `docs/planning/brainstorming.md` with a backlog story |
| Domain model / layering changes | `docs/architecture.md` (Mermaid) |
| Feature finished | Move story to `docs/planning/feature-history.md` (1-3 line summary) |
| Release / merge to main | `docs/changelog.md` |
| Any non-trivial prompt that shaped the design | Append to `docs/process/ai-prompt-log.md` |
