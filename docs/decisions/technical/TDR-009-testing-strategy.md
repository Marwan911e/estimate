# TDR-009: Testing strategy — fake model by default, real model and PostgreSQL opt-in

- **Status:** Proposed (documents what is built)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Related:** [TDR-005](TDR-005-llm-backend.md), [TDR-008](TDR-008-deployment-and-ci.md),
  [Engineering lessons](../../learning/ENGINEERING_LESSONS.md)

## Context

The core of the app talks to an AI model that is slow, costs budget on a shared course server, gives
different answers each time and is not reachable from CI. The database in production is
PostgreSQL with a trigger that keeps transcripts append-only; CI should stay fast. `CLAUDE.md` asks
for TDD (failing JUnit test first).

## Problem

What do automated tests run against, and how do we still test the real model and the real
database?

## Alternatives considered

### Option A: Always test against the real model and PostgreSQL
- Pros: tests what runs in production.
- Cons: slow, flaky (the model varies), costs budget, needs secrets and the campus network in CI.

### Option B: Fakes only
- Pros: fast and repeatable.
- Cons: never shows how the real model behaves; never tests the PostgreSQL trigger or real locks.

### Option C: Fakes by default, real systems in opt-in tests
- Pros: fast normal builds, plus real-model and real-database checks when someone asks for them.
- Cons: opt-in tests only run when someone remembers to run them.

## Decision

Option C.

| Layer | What runs | When |
|-------|-----------|------|
| Unit and flow tests | Spring Boot tests on **H2 in PostgreSQL mode** with **`FakeLlm`** (scripted model replies) | every `mvn verify`, every CI run |
| Architecture rules | **ArchUnit** (`ArchitectureTest`): web, service, repository layering, no cycles between features | every build |
| Real database | `PostgresIntegrationTest`: migrations, Hibernate validation, the append-only trigger, a full Drill with row locks, account deletion | when `POSTGRES_TEST_URL` is set (CI has a postgres service) |
| Real model | `LiveJourneyTest` (whole Drills with model-written answers), `LiveModelInjectionTest` (4 injection attacks), `LiveResumeTest` | only with `LIVE_LLM=true` and the `LLM_*` settings, by hand |
| Frontend | Vitest: `App.test.jsx` and `api/client.test.js` (error handling, 401, polling) | every CI run |

Backend test classes cover: account journey and login throttle, template service, request size
filter and burst limiter, evaluation validator and recovery, Drill flow, safety, concurrency and
burst limit, topic catalog, session controller, CV reader, Resume service, verdict validator and
Resume controller.

Rules:

- The real model is **never** called in a normal build.
- A bug found with the real model gets a fake-model test that reproduces it before the fix (this is
  how the "wrong answer repeated" and "no Senior question" bugs were fixed).
- New behaviour starts with a failing test (TDD).

## Advantages

- `mvn verify` runs offline in about the time of a normal Spring build, with no secrets.
- The real-model tests found bugs the fakes could not (repeats, no Senior escalation, ignored
  choice-question rule).
- PostgreSQL-only parts (trigger, locks) are tested on PostgreSQL 17.

## Disadvantages

- **Frontend coverage is thin:** no page has its own test; the Drill, Result, Resume Report and
  sign-up screens are only checked by hand.
- Live tests depend on someone running them; their last results are in
  [feature-history.md](../../planning/feature-history.md), not in CI.
- H2 is not PostgreSQL: a query that works on H2 can still fail on PostgreSQL if
  `PostgresIntegrationTest` does not cover it.

## Consequences

- Every feature that calls the model needs a `FakeLlm` script for its tests.
- Real-model checks are run and reported by hand before a demo or after a prompt change.

## Revisit when

- A frontend bug reaches a demo. Then add page tests (React Testing Library) for Drill and Result
  first.
- The live tests get a stable budget. Then run them on a schedule.
