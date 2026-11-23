# Architecture Decision Records

One file per important decision. Copy [TEMPLATE.md](TEMPLATE.md), use the next number, and add
it to the table. Do not write ADRs for trivial implementation details.

An ADR is **Accepted** only after the team (or the developer responsible) approved it. Open
questions stay **Proposed** until decided. Every team member should be able to explain every
Accepted ADR.

| ADR | Title | Status |
| --- | ----- | ------ |
| [ADR-001](ADR-001-architecture-style.md) | Architecture style: layered monolith + React SPA | Accepted (team review pending) |
| [ADR-002](ADR-002-database-selection.md) | Database: PostgreSQL + Spring Data JPA | Accepted (team review pending) |
| [ADR-003](ADR-003-authentication-strategy.md) | Authentication: Spring Security with session cookies | Accepted (team review pending) |
| [ADR-004](ADR-004-api-design.md) | API design: REST/JSON under same-origin `/api` | Accepted (team review pending) |
| [ADR-005](ADR-005-llm-backend.md) | AI interview backend: server-side quiz sessions, usage limits, validated results | Proposed (waiting for approval) |
| [ADR-006](ADR-006-cv-input.md) | CV input: optional PDF upload that suggests a category | Accepted (team review pending) |
| [ADR-007](ADR-007-discovery-first.md) | Discovery-first assessment: find the user's area, then go deeper | Accepted (team review pending) |
