# PDR-009: Author entry point for assessments and rubrics

- **Status:** Proposed (open question for the team; nothing is built)
- **Date:** 2026-11-26
- **Deciders:** open (team review)
- **Related concepts:** [SECURITY_ENGINEERING](../../learning/SECURITY_ENGINEERING.md) (authorization),
  [TDR-006](../technical/TDR-006-domain-model.md) (assessment template), [PDR-007](PDR-007-levels-and-rubric.md) (rubrics)

## Context

The course brief describes two entry points: an **Author**, who configures an assessment (topic, rubric or
matrix, turn budget), and a **Candidate**, who takes it. esti·mate only has the Candidate side. A candidate can
type any technology (a custom topic gets the generic `default-rubric.md`), but nobody can define a different
rubric without changing code (`assessment/technology-rubrics.md`) or editing the `assessment_template` row by hand.
`AssessmentTemplateService.define()` and `addScenario()` exist, but only tests call them; no route exposes them.
Accounts have no roles (`AuthenticatedUser.getAuthorities()` is empty).

The peer audit of 2026-11-26 scored this as the main gap of dimension 2.4: the flexibility test ("create an
assessment on an unrelated topic with its own rubric, through the Author entry point only") cannot be run.

## Problem

Should esti·mate get an Author entry point, and if so, how is an Author kept apart from a Candidate?

## Alternatives considered

### Option A: No Author role; document the product choice
- Pros: no new attack surface; matches PDR-002/003 (self-assessment for developers); no new UI.
- Cons: fails the course requirement; rubrics stay AI-written drafts that only developers can change.

### Option B: Author role on the same accounts, server-side endpoints, small admin screen
- An `ROLE_AUTHOR` authority on `UserEntity` (migration), granted from configuration or by an existing author,
  never by sign-up.
- `GET/PUT /api/author/templates/{technology}` (rubric, turn budget) and `POST .../scenarios`, all behind
  `.requestMatchers("/api/author/**").hasRole("AUTHOR")` in `SecurityConfig`, with DTO records that are separate
  from the candidate DTOs. Rubric text never appears in a candidate response (existing `DrillSafetyTest` rules).
- An "Author" screen with its own route, hidden from candidates.
- Pros: meets the brief; reuses `AssessmentTemplateService.define()` (limits are already validated and tested);
  a clear authorization test ("a candidate gets 403 on /api/author/**").
- Cons: a privileged role to protect (CSRF already applies; needs audit logging of rubric edits); more UI.

### Option C: Author tooling outside the app (CLI or SQL migration per rubric)
- Pros: no web attack surface at all.
- Cons: not an "entry point" for non-developers; does not pass the flexibility test as worded.

## Decision

Recommendation: **Option B**, built test-first, starting with the authorization test. Open questions for the team:
who grants the first Author, whether authors may also define custom (non-catalog) topics, and whether a rubric
edit needs a second author's review before it grades real Drills (see PDR-007, "AI-written drafts").

## Advantages

Meets the course requirement with the service layer that already exists; makes rubrics reviewable by people.

## Disadvantages

A new privileged role and screen to secure and test.

## Consequences

New migration (role), new `author` web package (or `assessment.web`), `SecurityConfig` rule, ArchUnit stays
web → service → repository. Backlog story to add once decided.

## Revisit when

The team decides the brief's Author requirement is out of scope, or a second deployment needs per-company rubrics.
