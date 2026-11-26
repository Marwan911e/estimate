# TDR-010: One backend instance — sessions, rate limits and evaluations kept in memory

- **Status:** Proposed (documents what is built)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Related:** [TDR-001](TDR-001-architecture-style.md) (one deployment), [TDR-003](TDR-003-authentication-strategy.md),
  [TDR-005](TDR-005-llm-backend.md), [TDR-008](TDR-008-deployment-and-ci.md)

## Context

[TDR-001](TDR-001-architecture-style.md) chose one backend deployment. Several features keep state
in the memory of that one process instead of the database. Each was a small decision on its own;
together they mean the backend cannot simply be scaled to two instances, and a restart forgets
some things.

## Problem

Which state may live only in the backend's memory, and what does that cost?

## Alternatives considered

### Option A: Keep it in memory (one instance)
- Pros: no extra infrastructure; simple code; fast.
- Cons: lost on restart; wrong with two or more instances.

### Option B: Shared store (PostgreSQL tables or Redis) for everything
- Pros: survives restarts; works with several instances.
- Cons: more tables or a new service; more code and tests; not needed for a course demo.

## Decision

Option A, for these four things:

| State | Where | After a restart | With 2+ instances |
|-------|-------|-----------------|-------------------|
| **Login sessions** (`JSESSIONID`, 8 h) | servlet container memory (no Spring Session) | everyone is logged out | a user is logged out when the next request hits the other instance |
| **Login throttle** (5 wrong passwords, 15 min block) | `LoginThrottle`, map keyed by username + client address | count reset | each instance counts alone (up to 5 per instance) |
| **Burst limit** (12 model calls per user per minute) | `ModelCallLimiter`, sliding window per user | reset | each instance allows 12 |
| **Sign-up limit** (20 per minute per client address, `limits.registrations-per-minute`) | `ModelCallLimiter` in `AuthController` | reset | each instance allows 20 |
| **Share view limit** (60 per minute per client address) | `ModelCallLimiter` in `SkillCardController` | reset | each instance allows 60 |
| **Running evaluations** | `@Async` task on Spring's default executor | the task is lost; on startup the `PENDING` evaluation is marked `FAILED` and the user can retry | fine (any instance can run it) |

Everything that must not be lost is in PostgreSQL: accounts, Goals, Drills, transcripts,
results, Resume Reports. The daily limits (10 Drills, 3 Resume Reports) are counted from those
tables, so they survive restarts and work across instances.

## Advantages

- No Redis, no session table, no job queue to run or explain.
- Clear rule: limits that protect money per day are in the database; short-lived protections are
  in memory.

## Disadvantages

- A backend restart logs everyone out and fails evaluations in progress (they can be retried).
- The login throttle and the share limit count by the client address that nginx forwards
  (`X-Forwarded-For`, trusted from private addresses only). A client behind the same NAT (a campus) shares one
  address, so 5 wrong passwords block that username for everyone on that network, not only that person.
- Running two backend instances would quietly weaken the login throttle and the burst limit.

## Consequences

- Deploy with exactly one backend container.
- Before adding a second instance: move sessions to Spring Session (JDBC), the limits to a shared
  store, and evaluations to a queue (also a Post-MVP backlog item).

## Revisit when

- The app needs two instances or zero-downtime deploys.
- Restarts during use become common (then evaluations should survive them).
- Many users share one NAT address and the throttle blocks too much: then count by session or
  account instead.
