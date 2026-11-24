# TDR-004: API design — REST/JSON under a same-origin `/api` path

- **Status:** Accepted (team review pending)
- **Date:** 2026-11-23
- **Deciders:** one team member during the Docker/CI merge; to be confirmed by the team
- **Related concepts:** [REST, same-origin and CORS](../../learning/BACKEND_ENGINEERING.md), [Frontend API client](../../learning/FRONTEND_ENGINEERING.md)

## Context

- The backend exposes `GET /api/hello` with Spring MVC returning JSON.
- In Docker, nginx serves the React build and forwards `/api/*` to the backend container,
  which is not published to the host.
- In development, the Vite dev server proxies `/api` to `http://localhost:8080`.
- The first frontend API client called `http://localhost:8080` directly. That broke when
  the app runs on another port (`PORT=3000 docker compose up`).

## Problem

How does the frontend talk to the backend, and in what API style?

## Alternatives considered

### API style
- **REST + JSON** (chosen): built into Spring MVC, simple to test with a browser/curl/MockMvc,
  matches the course material.
- **GraphQL**: flexible queries, but needs a schema, extra libraries and new concepts. It helps
  when many different clients need different data shapes, which we don't have.

### How the frontend reaches the backend
- **Same-origin relative `/api` path via proxy** (chosen): the browser only talks to one origin;
  nginx and Vite forward requests.
- **Absolute backend URL + CORS**: frontend calls `http://localhost:8080` directly; backend
  allows the frontend origin with CORS. Requires knowing the backend URL at build time and
  exposing the backend port.

## Decision

- REST with JSON. All endpoints are under `/api`.
- The frontend calls relative paths (`/api/...`) through `frontend/src/api/client.js`.
  `VITE_API_URL` can override the base URL when needed.
- `WebConfig` keeps a CORS rule for `http://localhost:5173` only as a fallback for running
  the frontend against a backend on another address.

## Advantages

- Works the same in development and Docker, on any port.
- No CORS in normal operation; the backend is not directly exposed in Docker.
- All backend calls in one file, easy to find and change.

## Disadvantages

- Depends on proxy configuration in two places (`vite.config.js`, `nginx.conf`) that must be
  kept in sync.
- The CORS fallback is extra configuration that may become unused.

## Consequences

- New endpoints use `/api/<resource>` paths and plural nouns (e.g. `/api/estimates/{id}`).
- Use HTTP methods and status codes properly (GET/POST/PUT/DELETE; 201, 400, 404, ...).
- Return DTOs, not entities. API error format still to be defined.

## Revisit when

- The frontend is deployed separately from the backend (different domains), which requires CORS.
- Many clients with very different data needs appear (consider GraphQL).
- We need API versioning (`/api/v1`) because external clients depend on it.
