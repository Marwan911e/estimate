# TDR-002: Database selection — PostgreSQL + Spring Data JPA

- **Status:** Accepted (team review pending)
- **Date:** 2026-11-23
- **Deciders:** approved by one team member; to be confirmed by the team
- **Related concepts:** [SQL vs NoSQL, normalization](../../learning/DATABASE_ENGINEERING.md)

## Context

The backend has no persistence yet (`repository/` and `model/` are empty). The domain model of
**estimate** has not been written down yet.

**Scope note (2026-11-23):** the project concept lists the database and saved history as out of
scope for the MVP. The team has since decided to include a database and a login, so this ADR is
needed. The concept document still has to be updated to match.

## Problem

Which database (and data access approach) should the backend use?

## Questions to answer first

These were the questions we listed before choosing. Answers still to be written down by the team:

1. What are the main entities (users, projects, estimates, tasks, ...) and how do they relate?
2. Do operations need transactions, e.g. updating several records that must stay consistent?
3. How will data be queried: by ID, by filters, with aggregations or reports?
4. How much data do we expect? (For a course project, small.)
5. Does the course require or recommend a specific database?

## Alternatives considered

### Option A: PostgreSQL + Spring Data JPA
- Pros: relational model fits data with relationships; ACID transactions; widely used; runs
  easily as a Docker Compose service.
- Cons: schema changes need migrations (Flyway/Liquibase); JPA has a learning curve
  (lazy loading, N+1 queries).

### Option B: H2 (in-memory or file) + Spring Data JPA
- Pros: zero setup, good for tests and early prototyping.
- Cons: not a production database; SQL dialect differences hide bugs that appear later
  in PostgreSQL.

### Option C: MongoDB + Spring Data MongoDB
- Pros: flexible schema; documents can map naturally to nested data.
- Cons: weaker fit if data is highly relational; multi-document transactions are more limited.

## Decision

Option A: PostgreSQL as the database, accessed through Spring Data JPA. PostgreSQL runs as a
service in Docker Compose.

## Advantages

- Relational tables and foreign keys suit data where entities relate to each other
  (users, projects, estimates).
- ACID transactions keep multi-record updates consistent.
- One well-documented stack (Spring Data JPA + PostgreSQL) that most tutorials cover.
- Local, CI and Docker setups all run the same database engine.

## Disadvantages

- Every schema change needs a migration script.
- JPA hides SQL, so performance problems (N+1 queries, lazy loading errors) can go unnoticed
  until we look at the generated SQL.
- One more container to run locally. It needs to be up before the backend starts.

## Consequences

- **Saved history (decided):** for each quiz the category, the mode, the result and the user's
  answers are stored, so users can look back at past results.
- **Account deletion (decided):** users can delete their account and all their data. Quiz answers
  are personal data, so deletion must remove them as well. There is **no automatic deletion**
  (team decision 2026-11-25): history is kept until the user deletes their account.
- New dependencies in `backend/pom.xml`: `spring-boot-starter-data-jpa`, the PostgreSQL JDBC
  driver, and a migration tool.
- `docker-compose.yml` gets a `db` service (PostgreSQL) with a named volume for data. The
  backend gets `depends_on: db`.
- Database credentials come from environment variables (`.env`, gitignored). They are never
  committed. See [SECURITY_ENGINEERING.md](../../learning/SECURITY_ENGINEERING.md#secrets).
- Entities go in `model/`, Spring Data repositories in `repository/`. Controllers return DTOs,
  never entities ([TDR-001](TDR-001-architecture-style.md)).
- Do not use `spring.jpa.hibernate.ddl-auto=update` for the real schema. The schema is owned
  by migration scripts.
- Still open, decide when the first entity is added:
  - Migration tool: Flyway or Liquibase.
  - Test database: Testcontainers (real PostgreSQL, needs Docker in CI) or H2 (faster, but a
    different SQL dialect).

## Revisit when

- The domain model turns out to be mostly nested documents with few relationships.
  Then reconsider Option C.
- The course or deployment target requires a different database.
- Tests against PostgreSQL make CI too slow or too fragile. Then reconsider only the test
  database choice, not the production one.

## Implementation status (2026-11-24)

- Migration tool: **Flyway** (`backend/src/main/resources/db/migration`). PostgreSQL-only parts
  live in `db/postgres` (the trigger that makes `transcript_entry` append-only).
- Test database: **H2 in PostgreSQL mode**, so `mvn verify` and CI need no Docker. The migrations
  are plain SQL that runs on both.
- Tables: `app_user` (account and Goal), `interview_session`, `transcript_entry` (append-only
  ledger), `evaluation` (result JSON per Drill).
- Local database: `docker compose up -d db`.
