# CLAUDE.md

Team Beta project **estimate** (university IDSE course, 5 developers).

## Stack

- `backend/` Spring Boot 3.4 on Java 21, Maven. Layered packages under `com.idse.beta`:
  `config/`, `controller/`, `service/`, `repository/`, `model/`, `dto/`.
- `frontend/` React 19 + Vite. `src/api/` (backend calls), `components/`, `pages/`, `hooks/`.
- Frontend calls the backend through a same-origin `/api` path: the Vite dev proxy
  (`vite.config.js`) and nginx in Docker (`frontend/nginx.conf`) forward it to port 8080.
- Docker Compose for the full app, GitLab CI (`.gitlab-ci.yml`) runs lint, tests, build, `mvn verify`.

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
