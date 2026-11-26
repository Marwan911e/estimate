# PDR-008: Skill Card — what it shows and which result counts

- **Status:** Proposed (documents what is built)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Details:** point 8 of [PDR-003](PDR-003-goal-and-drills.md); Resume Report entries from
  [PDR-004](PDR-004-resume-report.md)
- **Related:** [PDR-007](PDR-007-levels-and-rubric.md) (levels)

## Context

PDR-003 says results are "collected on the user's Skill Card, which shows the Goal as an outline
and the levels reached so far". It does not say what happens with several Drills of one technology,
with a Resume Report and a Drill for the same technology, or what the card suggests next.
`SkillCardService` decides all of this. The card is shown as **Profile** in the app and its summary
is on Home ([PDR-005](PDR-005-design-v3.md)).

## Problem

Which technologies appear on the Skill Card, which result sets their level, and what is suggested
next?

## Alternatives considered

### Option A: Best result counts
- Pros: motivating; a bad day does not lower the card.
- Cons: hides a decline; invites retrying until lucky.

### Option B: Latest result counts
- Pros: shows the current state; a retry after learning shows progress.
- Cons: a worse retry lowers the card.

### Option C: Average of all results
- Pros: smooths out noise.
- Cons: learning shows slowly; levels are not numbers, so an average is hard to explain.

## Decision

Option B, with these rules:

1. **No Goal, no card.** Until a Goal is set the card is empty.
2. **Rows, in order:** the **featured technologies of the Goal role** (for example Frontend:
   JavaScript, TypeScript, React, HTML & CSS), then other technologies the user drilled, then
   technologies only a Resume Report covered.
3. **The latest Drill counts.** The row shows the level and confidence of the newest finished Drill
   for that technology, the number of Drills and the date of the last one.
4. **A Drill always beats a Resume Report** for the same technology. Between Resume Reports, the
   newest holds-up claim counts. A Resume Report level is capped at Mid-level, confidence low, and
   the row says where it comes from.
5. **Status per row:** not assessed, below the Goal, or at the Goal. The Goal level is the same for
   every technology of the role.
6. **Suggested next Drill:** the first featured technology of the role that is not assessed yet;
   otherwise the one furthest below the Goal; otherwise none. It is only a suggestion (PDR-003
   point 6).
7. **The card stores nothing itself.** It is built on every request from Drill results and Resume
   Reports, so deleting a report or the account updates it at once.

## Advantages

- Shows progress honestly: learn, retry, see the new level.
- Simple to explain in the defense: "newest Drill wins, Drill beats CV".
- No extra table, nothing to keep in sync.

## Disadvantages

- One weak retry lowers a technology, even after a strong earlier Drill.
- Only featured technologies of the role appear as outline rows; a non-featured technology appears
  only after a Drill.
- Built on each request: fine at this size, but it reads all results of the user every time.

## Consequences

- `SkillCardService` depends on the public services of `account`, `evaluation` and `resume`; no
  repository of its own (ArchUnit keeps it that way).
- `GET /api/skill-card` returns the Goal, the rows and the suggestion.

## Open questions

- Latest or best? Testers may find a drop after a retry discouraging.
- Should the Goal level differ per technology? (See [PDR-007](PDR-007-levels-and-rubric.md).)

## Revisit when

- Users complain that a retry lowered their card.
- The card gets slow for users with many Drills. Then store a summary per technology.
