# System design

## Current system

```
Browser ──► frontend (nginx in Docker / Vite in dev)
              ├── /        → React single-page app (static files)
              └── /api/*   → backend (Spring Boot, port 8080)
                               ├── PostgreSQL: users, quiz sessions, results (planned, ADR-002)
                               └── AI service (FH Dortmund, to be confirmed) behind an interface (ADR-005)
```

- One backend process, one frontend, one repository.
  See [ADR-001](../decisions/ADR-001-architecture-style.md) and [ADR-004](../decisions/ADR-004-api-design.md).
- Everything runs with `docker compose up`. CI runs lint, tests and builds on every push.

## Topics not yet introduced

Scaling, load balancing, caching and rate limiting will be added here when the project gives a
real reason to learn them.
