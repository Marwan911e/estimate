# Engineering lessons

Real lessons from this project. Add new entries at the top.

## 2026-11-23: A folder rename on a shared branch broke a parallel branch

**What happened.** `java-project/` was renamed to `backend/` and pushed straight to `dev`.
At the same time, the `devops/docker` branch added a Dockerfile, `docker-compose.yml` and
`.gitlab-ci.yml` that all pointed at `java-project/`. Merging needed conflict resolution
and path fixes.

**Lesson.** Structural changes (renames, moved folders, shared config) affect everyone's open
branches. Announce them, do them early, and merge through an MR so others see them coming.

## 2026-11-23: A hard-coded backend URL broke a configurable port

**What happened.** The frontend API client defaulted to `http://localhost:8080`. With
`PORT=3000 docker compose up`, the page loaded on port 3000 but still called 8080.

**Lesson.** Let the infrastructure route requests (relative `/api` + proxy) instead of
baking environment details into the frontend build. See [ADR-004](../decisions/ADR-004-api-design.md).

## 2026-11-23: Template tests keep testing the template

**What happened.** `App.test.jsx` checked for the Vite template text "Get started". After
the template page was replaced, the test would have failed in CI.

**Lesson.** When removing generated boilerplate, search for tests and config that depend on it.

## Questions to revisit

- What is the domain model of `estimate`? Needed to design the tables for [ADR-002](../decisions/ADR-002-database-selection.md).
- Do we need roles, and what may each role do? Left open in [ADR-003](../decisions/ADR-003-authentication-strategy.md).
- What error response format should the API use?

## Misconceptions corrected

(none recorded yet)
