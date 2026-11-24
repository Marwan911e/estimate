# PDR-002: Discovery-first assessment — find the user's area, then go deeper

- **Status:** Accepted (team review pending). To be superseded by
  [PDR-003](PDR-003-goal-and-drills.md) (Proposed) when that is accepted.
- **Date:** 2026-11-23
- **Deciders:** Option A chosen by one team member; the team confirms on the question page
- **Related concepts:** [Layered architecture](../../learning/ARCHITECTURE_CONCEPTS.md)

## Context

The project concept (Nov 22, 2026) starts with a home page where the user **picks a category**
(Backend, Frontend, DevOps or Full assessment) and a mode. The team decided to build **one mode
first**, and a team member wants the app to start by **finding out what the user knows**, not by
asking them to pick a topic. A user who is new to the field may not know which area to choose.

## Problem

How does the app start the assessment when the user does not pick a topic?

## Alternatives considered

### Option A: Discovery first
A short mixed round (a few questions across Backend, Frontend and DevOps) shows the user's
strongest area. The remaining questions go deeper in that area, and the result names the area and
the level.
- Pros: the user does not need to know their area; fits the idea "your mate for estimating your
  level"; works well with an optional CV ([PDR-001](PDR-001-cv-input.md)).
- Cons: the app decides the topic during the quiz, so the prompt and the backend are more complex;
  the mixed round gives less depth per topic.

### Option B: The user picks a category (the original concept)
- Pros: simple; every question is aimed at one topic.
- Cons: the user must already know what they want to test.

## Decision

Option A.

1. The quiz starts with a **short mixed round**. It is proposed to use about half of the questions
   (for example 3 of 6 in Quick mode). The exact split is still open.
2. The AI picks the **strongest area** from those answers. If a CV was given, it can help the AI
   choose the first topics, but it never sets the level ([PDR-001](PDR-001-cv-input.md)).
3. The remaining questions go **deeper in that area**.
4. The result names the **area and the level**, for example "Backend, Junior+".
5. The user does not pick a category on the home page.

## Advantages

- The user can start with one tap and no decision.
- The result answers "what am I strongest at, and how good am I there?".
- The mixed round and the deeper round use the same question format.

## Disadvantages

- The home screen in the concept changes (no category picker).
- The backend must decide the area, so the prompt is more complex and harder to test for
  consistency.
- A short mixed round gives low confidence about the area. The result must say so.
- Prompt files change: `categories/` are used as the deep-dive step, and a new discovery prompt is
  needed.

## Consequences

- The result JSON includes the **area** and an **area confidence**, in addition to the level.
- The question format includes a **topic** and a **difficulty**, so the backend can count questions
  per area.
- The concept document needs updating: the home page flow changes, and one mode comes first.
- The question cap stays enforced by the backend ([TDR-005](../technical/TDR-005-llm-backend.md)).

## Open questions

- How many questions are in the mixed round, and how many go deeper?
- What happens when no area is clearly strongest?
- Does the result show one level, or one level per area?
- Which areas does the first release include (Backend, Frontend, DevOps)?

## Revisit when

- Testers find the mixed round confusing or the area guess is often wrong. Then go back to Option B
  or let the user override the area.
- More modes are added. Longer modes can use a bigger mixed round.
