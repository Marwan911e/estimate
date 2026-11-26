# TDR-011: The New Drill queue lives on the server

- **Status:** Accepted
- **Date:** 2026-11-26
- **Deciders:** marwan (developer), 2026-11-26
- **Related concepts:** [PDR-005](../product/PDR-005-design-v3.md) (technology queue), [PDR-010](../product/PDR-010-pick-for-me.md) (Pick for me), E15 in [brainstorming](../../planning/brainstorming.md)

## Context

New Drill can pick several technologies. The backend drills one technology per session, so the first
starts and the rest wait; Result offers "Next: <technology>". The waiting list was kept in the
browser's `sessionStorage`. "Pick for me" (PDR-010) made multi-technology runs the default for new users.

## Problem

The queue was lost when the tab closed, and another device never saw it (E15). Where should it live?

## Alternatives considered

### Option A: `drill_queue` table in the interview feature (chosen)
- Pros: survives tab close and device switch; stays inside the interview feature (ArchUnit boundaries);
  rows go with the account (foreign key cascade + `AccountDeletedEvent`).
- Cons: a migration (V14), one more endpoint, one more table to back up.

### Option B: a text column on `app_user`
- Pros: no new table.
- Cons: interview data in the account feature, crossing the boundary `ArchitectureTest` guards.

### Option C: keep `sessionStorage`
- Pros: no backend work. Cons: E15 stays.

## Decision

Option A. Table `drill_queue (owner_id → app_user, seq, technology)`, primary key `(owner_id, seq)`.

- `POST /api/sessions` takes an optional `queue`. It is validated **before** any model call
  (`InterviewRules.queue`: name rule only, at most 9, duplicates and the started technology dropped)
  and stored in the same transaction that completes the start, so a failed start leaves the old queue.
  `null` keeps the stored queue (Practise on Result or Skill Card), `[]` clears it.
- `GET /api/sessions/queue` returns it, next first. Drill and Result read it; Goal and Result write it.

## Advantages

- No lost queue; the same queue on every device.
- No model cost: queued names are checked fully (catalog or model) only when their own Drill starts.

## Disadvantages

- One extra request on the Drill and Result pages.
- The queue is per user, not per Drill: a past Drill opened from History also shows "Next" (as before).

## Consequences

- Migration V14, `DrillQueueEntity`/`DrillQueueRepository`, `InterviewService.queue()` and a
  `start(..., queue)` overload; `drillQueue.js` (sessionStorage) removed from the frontend.
- Tests: `DrillQueueTest` (6), a `SessionControllerTest` case, a client test; `PostgresIntegrationTest`
  runs V14 on PostgreSQL 17.

## Revisit when

- Users want several parallel plans (then a plan entity with its own id).
- A Training Plan replaces the plain list.
