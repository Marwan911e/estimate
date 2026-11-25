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
    account/ interview/ evaluation/ skillcard/ llm/   one package per feature,
                  each layered web/ -> service/ -> repository/
    assessment/   course ER entities (not used at runtime yet, TDR-006)
    config/       shared web/security configuration
qwen-app/   small stand-alone Node prototype (port 3100)
frontend/   React + Vite app
  src/
    api/          calls to the backend
    components/   reusable UI pieces
    pages/        one component per screen
    hooks/        custom React hooks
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

## CI

Every push and merge request runs frontend lint, tests and build, and backend `mvn verify` (compile, JUnit tests, package).

## Engineering docs

- [Architecture decisions (ADRs)](docs/decisions/README.md)
- [Engineering knowledge base](docs/learning/README.md)
- [How we work with AI](docs/process/HUMAN_IN_THE_LOOP.md) (rules for Claude Code are in `CLAUDE.md`)
