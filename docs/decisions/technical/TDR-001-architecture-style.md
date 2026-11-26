# TDR-001: Architecture style — layered monolith backend + React SPA

- **Status:** Accepted (team review pending)
- **Date:** 2026-11-23
- **Deciders:** approved by one team member during the project restructure; to be confirmed by the team
- **Related concepts:** [Monolith vs microservices, layered architecture](../../learning/ARCHITECTURE_CONCEPTS.md), [Backend layers](../../learning/BACKEND_ENGINEERING.md)

## Context

- Five students, one semester, one product (**estimate**).
- The starting code was a single Spring Boot class (`App.java`) acting as entry point and REST
  controller, plus a React/Vite template.
- Requirements are still being defined, so the structure must be easy to change.

## Problem

How should the backend code be organised, and should the system be one deployable or several?

## Alternatives considered

### Option A: Layered monolith (by technical layer)
`controller/ → service/ → repository/`, plus `model/`, `dto/`, `config/`. One Spring Boot app.
- Pros: the standard Spring layout, which most tutorials and the course use; easy for everyone to
  find things; one build, one deployment.
- Cons: as features grow, one feature's code is spread across several packages; nothing
  stops a controller from calling a repository directly.

### Option B: Modular monolith (package by feature)
`estimate/`, `user/`, ... each containing its own controller, service, repository.
- Pros: features stay together; module boundaries are visible; easier to split later.
- Cons: harder to set up before the features are known; needs discipline about
  cross-module access.

### Option C: Microservices
Separate services per domain, each with its own deployment and database.
- Pros: independent deployment and scaling per service.
- Cons: network calls, distributed data, service discovery, much more CI/CD and Docker work.
  It solves problems of large organisations, not a 5-person student team.

### Option D: Hexagonal / clean architecture
Domain core with ports and adapters.
- Pros: business logic independent of frameworks; very testable.
- Cons: more interfaces and mapping code; the extra structure only pays off when the domain
  logic is complex. Ours isn't known yet.

## Decision

Option A: a single Spring Boot application with layered packages, and a separate React SPA in
`frontend/`. Both live in one repository.

## Advantages

- The lowest complexity that still separates HTTP, business logic and data access.
- Every team member can work on it without learning extra architecture first.
- One backend deployment (one Docker container).

## Disadvantages

- Layer packages get crowded as features are added.
- Layer rules (controller → service → repository) are a convention only, so nothing enforces them.

## Consequences

- `App.java` only starts the application. Endpoints go in `controller/`, logic in `service/`.
- Controllers should return DTOs, not database entities.
- Cross-cutting setup (CORS, later security) goes in `config/`.

## Revisit when

- There are 4–5 or more clear feature areas and the layer packages hold many unrelated classes.
  Then move to package-by-feature (Option B) inside the same app.
- Business rules become complex enough that isolating them from Spring would help testing (Option D).
- A part of the system needs independent scaling or deployment. That is unlikely in this course.

## Amendment (2026-11-24, proposed — team review needed)

The "Revisit when" condition is met: the backend now has five feature areas (account, interview,
evaluation, skillcard, llm). The code was moved to **Option B, package by feature**, with the layers
inside each feature: `<feature>/web` (controllers, record DTOs) → `<feature>/service` (logic, the
feature's public contract) → `<feature>/repository` (JPA, private to the feature). Shared setup
stays in `config/`.

The rules are enforced by `ArchitectureTest` (ArchUnit) on every build: the service layer never
depends on web, repositories are used only by their own feature's service, a web layer only uses
its own feature, and features have no cycles. Features talk to each other only through public
services or events (for example `InterviewFinishedEvent` from interview to evaluation).
