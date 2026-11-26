Team Beta Project – **esti*mate***

**Team Members:**
|      Name      |   Surname   | Matr.N. |
| -------------- | ----------- | ------- |
| Illia          | Parkhomenko | 7219649 |
| Nasim          | Abhari      | 7226039 |
| Oluwatimilehin | Ogunme      | 7226705 |
| Marwan         | Ahmed       | 7226233 |
| Anastasiia     | Shovkova    | 7219229 |

**Confluence with artifacts:**
https://scrumproj.atlassian.net/wiki/x/rwDb

## Project structure

```
backend/    Spring Boot 3 (Java 21) REST API
  src/main/java/com/idse/beta/
    account/ interview/ evaluation/ resume/ skillcard/   one package per feature,
                  each layered web/ -> service/ -> repository/
    assessment/   rubric, turn budget and scenarios per technology (TDR-006)
    llm/          the only way to call the AI model (LlmClient)
    config/       shared web/security configuration, limits
  src/main/resources/
    db/migration/ Flyway migrations; db/postgres/ PostgreSQL-only parts
    prompts/      hidden prompts (server-side only)
    assessment/   level scale and draft rubric per technology
frontend/   React + Vite app
  src/
    api/          calls to the backend
    components/   reusable UI pieces
    pages/        one component per screen
    styles/       CSS per area
    constants/    shared values (levels)
    data/         mock data for screens without a backend yet (Job Trial)
    App.jsx, router.jsx, auth.jsx, theme.jsx   app shell, hash router, login state, theme
docs/       decisions (PDR/TDR), architecture, backlog, learning notes
```

## Requirements

- JDK 21 (make sure `JAVA_HOME` points to it)
- Maven 3.9+
- Node.js 20+ and npm

## Running locally

The backend stores interviews in PostgreSQL. Start the database first (needs Docker Desktop):

```
docker compose up -d db
```

Flyway creates the tables on the backend's first start. Tests do not need Docker: they use H2.

The AI Drill (`#/drill`) needs the Qwen2.5 model on the FH Dortmund AI server, so you
must be on the FH network or VPN. Copy `.env.example` to `.env` in the repo root and fill in the
values (ask the team for the key, never commit `.env`). The backend reads it on start, and Docker
Compose passes it to the backend container.

Backend (http://localhost:8080):

```
cd backend
mvn spring-boot:run
```

If port 8080 is taken, use `mvn spring-boot:run "-Dspring-boot.run.arguments=--server.port=8081"`
and set `VITE_API_URL=http://localhost:8081` in `frontend/.env`.

Frontend (http://localhost:5173, Vite forwards `/api` to the backend on port 8080):

```
cd frontend
npm install
npm run dev
```

## Tests

```
cd backend && mvn verify
cd frontend && npm run lint && npm test && npm run build
```

## Running with Docker

```bash
docker compose up -d --build   # app on http://localhost:8080
PORT=3000 docker compose up -d --build   # other port
docker compose down            # stop
```
The frontend container (nginx) serves the React app and forwards `/api/*` to the Spring Boot backend.

### Offline package for reviewers

`powershell -ExecutionPolicy Bypass -File scripts\package-offline.ps1` builds `offline-dist/estimate-offline.zip`
(about 300 MB): the three Docker images in `images.tar`, the compose file without build sections and the
scripts from [`offline/`](offline/). The reviewer needs only Docker and runs `Start estimate.bat` (or `./start.sh`), with no
downloads. The first run loads the images, creates `.env` with a random DB password and asks for the AI service URL (Enter keeps the FH server) and key.
The zip never contains our `.env` or key. Interviews still need the FH network or VPN.

## CI

Every push and merge request runs frontend lint, tests and build, and backend `mvn verify` (compile, JUnit tests, package).

## Engineering docs

- [Docs overview](docs/README.md)
- [Architecture decisions (ADRs)](docs/decisions/README.md)
- [Engineering knowledge base](docs/learning/README.md)
- [How we work with AI](docs/process/HUMAN_IN_THE_LOOP.md) (rules for Claude Code are in `CLAUDE.md`)
