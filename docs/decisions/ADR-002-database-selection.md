# ADR-002: Database selection

- **Status:** Proposed (open, not decided)
- **Date:** 2026-11-23
- **Deciders:** team
- **Related concepts:** [SQL vs NoSQL, normalization](../learning/DATABASE_ENGINEERING.md)

## Context

The backend has no persistence yet (`repository/` and `model/` are empty). The domain model of
**estimate** has not been written down yet.

## Problem

Which database (and data access approach) should the backend use?

## Questions to answer first

Discuss these as a team before choosing:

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

Not decided. Tentative recommendation, if the domain turns out to be relational: Option A
(PostgreSQL), with H2 or Testcontainers for tests. Confirm after the questions above are answered.

## Advantages / Disadvantages

To be filled in when decided.

## Consequences

To be filled in when decided (Docker Compose service, credentials handling, migrations, CI).

## Revisit when

To be filled in when decided.
