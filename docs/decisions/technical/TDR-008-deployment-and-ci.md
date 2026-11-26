# TDR-008: Deployment and CI — Docker Compose, nginx in front, GitLab checks

- **Status:** Proposed (documents what is built)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Related:** [TDR-001](TDR-001-architecture-style.md) (one backend), [TDR-004](TDR-004-api-design.md)
  (same-origin `/api`), [TDR-009](TDR-009-testing-strategy.md) (what CI runs)

## Context

The app has three parts: PostgreSQL, the Spring Boot backend and the React frontend. Five
developers run it on their own machines (some already have PostgreSQL on port 5432), and the
course needs a demo. There is no cloud budget and no hosting decision.

## Problem

How is the app started as a whole, and what checks run on every push?

## Alternatives considered

### Option A: Run each part by hand (`mvn spring-boot:run`, `npm run dev`, a local PostgreSQL)
- Pros: fastest feedback while coding.
- Cons: every developer sets up PostgreSQL; the demo depends on one laptop's setup.

### Option B: Docker Compose for the whole app, nginx serving the frontend and proxying `/api`
- Pros: one command; the same setup on every machine; same origin, so no CORS.
- Cons: Docker needed; one more proxy with its own timeouts.

### Option C: A cloud platform (Kubernetes, a PaaS)
- Pros: a real URL for the demo.
- Cons: cost, accounts, much more setup; not needed for the course.

## Decision

Option B for the full app; Option A stays the everyday development loop.

### Docker Compose (`docker-compose.yml`)

| Service | Image | Notes |
|---------|-------|-------|
| `db` | `postgres:17-alpine` | data in volume `db-data`; health check `pg_isready`; published on `127.0.0.1:${DB_PORT:-5432}` only, so local `mvn spring-boot:run` can use it |
| `backend` | built from `backend/Dockerfile` (Maven build stage, `eclipse-temurin:21-jre` run stage) | starts after `db` is healthy; gets `DB_*`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` |
| `frontend` | built from `frontend/Dockerfile` (Node build stage, `nginx:1.27-alpine` run stage) | the only public port: `${PORT:-8080}:80` |

- **nginx** (`frontend/nginx.conf`) serves the built React files and forwards `/api/` to
  `backend:8080`. It keeps the browser's `Host` header (without it Spring rejects POSTs as
  cross-origin with 403) and waits up to **120 s** for a reply.
- **Settings** come from `.env` (gitignored, see `.env.example`). Spring also reads `.env`
  directly for local runs.
- **Schema:** Flyway runs the migrations on backend start; Hibernate only validates.
- **Frontend routing:** a small hash router (`#/goal`, `#/drill`), so nginx needs no route rules.

### Local development

- `docker compose up -d db`, then `mvn spring-boot:run` and `npm run dev`.
- The Vite dev server proxies `/api` to the backend (`BACKEND_URL` in `frontend/.env`, default
  `localhost:8080`).

### Hardening (2026-11-26, security review)

- nginx sends `Content-Security-Policy` (scripts and styles from this site, Google Fonts for fonts, and
  `api.github.com` for the GitHub pop-up), `X-Frame-Options: DENY`, `nosniff`, a `Referrer-Policy` and a
  `Permissions-Policy`; `server_tokens` is off. The theme script lives in `public/theme-init.js`, not inline,
  so the policy needs no `unsafe-inline` for scripts. Styles still allow `unsafe-inline` for React's style
  attributes.
- The backend container runs as a non-root user.
- Compose requires `DB_PASSWORD` (no default password); `.env.example` uses a placeholder.
- Spring Boot 3.5.16 (3.4.4 had CVE-2026-40973 with no fix on its line).
- These headers are not yet checked against the running stack: Docker was not running when they were added.

### GitLab CI (`.gitlab-ci.yml`)

One `check` stage, on every push and merge request, two parallel jobs:

- **frontend** (`node:22-alpine`): `npm ci`, `npm run lint`, `npm test`, `npm run build`.
- **backend** (`maven:3.9-eclipse-temurin-21` with a `postgres:17-alpine` service):
  `mvn -B verify`, which runs all tests (H2, plus `PostgresIntegrationTest` against the service)
  and builds the jar.

There is no deploy stage and no image push: CI only checks.

### `qwen-app/` (removed 2026-11-26)

The Node mini-app of course hands-on task 1 (port 3100) was removed: nothing in the app used it,
and the Spring Boot Drill replaced it. It is still in the git history (commit `aa4d194`).

## Advantages

- `docker compose up -d --build` gives the full app on one port on any machine.
- The database port is configurable for machines that already run PostgreSQL.
- Every merge request is linted, tested on real PostgreSQL and built.

## Disadvantages

- **Timeouts do not line up:** the model call may take up to 90 s and can be retried, but nginx
  waits 120 s. A slow turn in Docker can return **504** while the backend still saves it (E17).
- **Not every setting reaches the container:** Compose passes only `LLM_MODEL`, not
  `LLM_INTERVIEWER_MODEL`, `LLM_EVALUATOR_MODEL`, `LLM_TIMEOUT_SECONDS` or
  `MODEL_CALLS_PER_MINUTE`, so changing them in `.env` has no effect in Docker (E18).
- The client address reaches the backend only through nginx's `X-Forwarded-For` header, which Spring trusts from
  private addresses only (Docker's network). If the backend port were published directly, the header could be
  forged from a private address; keep it internal (see [TDR-010](TDR-010-single-instance-state.md)).
- No HTTPS. The session and CSRF cookies get the `Secure` flag only when `COOKIE_SECURE=true`; the default
  `false` is for local use. nginx sends `X-Forwarded-Proto`, so TLS can be terminated in front of it later.
- The CI file has not been confirmed on GitLab with the postgres service yet.

## Consequences

- New settings must be added in three places: `application.properties`, `.env.example` and the
  `backend.environment` block of `docker-compose.yml`.
- Anything that waits for the model needs an nginx timeout above its longest wait.

## Revisit when

- The app gets a public demo URL. Then add HTTPS (set `COOKIE_SECURE=true`, add HSTS) and a deploy stage.
- 504s show up in Docker tests. Then raise `proxy_read_timeout` (for example to 200 s) or shorten
  the model timeout.
