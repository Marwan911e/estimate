# Decision Records

One file per important decision. Copy [TEMPLATE.md](TEMPLATE.md), put it in the right folder,
give it the next free number of that folder, and add it to the matching table below. Do not
write ADRs for trivial implementation details.

Decisions are split into two folders:

- **[technical/](technical/)**, numbered `TDR-001`, `TDR-002`, ...: how we build the system
  (architecture, database, security, API, infrastructure). Usually decided by the developers.
- **[product/](product/)**, numbered `PDR-001`, `PDR-002`, ...: what the app does for the user
  (features, user flow, scope). Should be decided by the whole team, because it changes what we deliver.

If a decision is both, put it where its main question is, and link to it from the other side.
Each folder has its own numbering, so always write the prefix: `TDR-003` and `PDR-003` are
different decisions. "ADR" is still used as the general name for both kinds.

An ADR is **Accepted** only after the team (or the developer responsible) approved it. Open
questions stay **Proposed** until decided. Every team member should be able to explain every
Accepted ADR.

## Technical decisions

| ID | Title | Status |
| --- | ----- | ------ |
| [TDR-001](technical/TDR-001-architecture-style.md) | Architecture style: layered monolith + React SPA | Accepted (team review pending) |
| [TDR-002](technical/TDR-002-database-selection.md) | Database: PostgreSQL + Spring Data JPA | Accepted (team review pending) |
| [TDR-003](technical/TDR-003-authentication-strategy.md) | Authentication: Spring Security with session cookies | Accepted (team review pending) |
| [TDR-004](technical/TDR-004-api-design.md) | API design: REST/JSON under same-origin `/api` | Accepted (team review pending) |
| [TDR-005](technical/TDR-005-llm-backend.md) | AI interview backend: server-side quiz sessions, usage limits, validated results | Proposed (waiting for approval) |
| [TDR-006](technical/TDR-006-domain-model.md) | One assessment domain model | Accepted (team review pending) |
| [TDR-007](technical/TDR-007-github-in-browser.md) | Read GitHub from the browser for the first version | Proposed (built as a first version) |

## Product decisions

| ID | Title | Status |
| --- | ----- | ------ |
| [PDR-001](product/PDR-001-cv-input.md) | CV input: optional PDF upload that suggests a category | Accepted (team review pending), to be superseded by PDR-004 |
| [PDR-002](product/PDR-002-discovery-first.md) | Discovery-first assessment: find the user's area, then go deeper | Accepted (team review pending), to be superseded by PDR-003 |
| [PDR-003](product/PDR-003-goal-and-drills.md) | Goal and Drills: short single-topic assessments measured against a target role | Proposed (waiting for approval), amended by PDR-005 and PDR-006 |
| [PDR-004](product/PDR-004-resume-report.md) | Resume Report: optional check of the skills a CV claims | Accepted (team review pending), CV text stored, chat since 2026-11-26 |
| [PDR-005](product/PDR-005-design-v3.md) | Design v3: landing page, app shell, multi-technology New Drill, Product Manager role | Proposed (built for review) |
| [PDR-006](product/PDR-006-choice-questions.md) | Multiple-choice questions in the Drill | Proposed (built for review) |
