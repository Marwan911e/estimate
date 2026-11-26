# PDR-010: "Not sure? Pick for me" on New Drill

- **Status:** Accepted
- **Date:** 2026-11-26
- **Deciders:** marwan (developer), 2026-11-26
- **Related concepts:** [PDR-003](PDR-003-goal-and-drills.md) (Goal and Drills), [TDR-006](../technical/TDR-006-domain-model.md) (one blueprint per technology)

## Context

Step 3 of New Drill asks the user to pick technologies. A beginner often does not know which ones a
role needs (DevOps shows five popular tools, plus AI tools). The only guidance, "Suggested for you",
appears after a first Drill. Each technology is its own Drill of about 15 minutes, so picking
everything means over an hour.

## Problem

How does a user who does not know what to pick get into a sensible Drill without choosing manually?

## Alternatives considered

### Option A: Preselect a recommended set
- Pros: frontend only; the user sees and can edit the choice.
- Cons: still a step to confirm; the user asked to skip it.

### Option B1: "Pick for me" starts a starter set right away, one Drill per technology (chosen)
- Pros: one click, straight into the Drill; reuses the existing queue (first Drill starts, others
  wait in sessionStorage); rubric, evaluator and Skill Card stay per technology; no backend change.
- Cons: the role×level list lives in the frontend and must be kept in step with the backend catalog.

### Option B2: One mixed Drill across several technologies
- Pros: closer to a real interview.
- Cons: needs a merged rubric, an evaluator that splits scores per technology, a migration and Skill
  Card changes (several days plus a TDR).

### Option C: Only a hint text ("start with 1-2")
- Pros: trivial. Cons: does not remove the decision.

## Decision

Option B1. Step 3 shows a "Not sure? Pick for me" button with three starter technologies for the
chosen role and level (`frontend/src/constants/starterSets.js`), most basic first. Clicking it saves
the Goal if needed, starts the first Drill and queues the other two. Example: Junior DevOps gets
Linux, Git, Docker; Kubernetes comes in at Mid-level.

## Advantages

- No choice needed; about 45 minutes in total, pausable.
- No new backend surface, so no new security or LLM risk.

## Disadvantages

- The sets are a team judgement, not data-driven.
- Names are duplicated from `TopicCatalog`; a renamed topic breaks silently (it would be treated as
  an unlisted technology and checked by the model).

## Consequences

- New file `starterSets.js` with a unit test; `Goal.jsx` `start()` takes the list to start.
- The queue lived in sessionStorage and was lost with the tab; since TDR-011 it is on the server.

## Revisit when

- Users want one interview across technologies (then B2, with a TDR).
- The Skill Card has enough results to suggest gaps instead of a fixed set.
- The sets should be editable without a frontend release (move them into `TopicCatalog`).
