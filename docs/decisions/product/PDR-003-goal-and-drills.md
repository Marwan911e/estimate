# PDR-003: Goal and Drills — short single-topic assessments measured against a target role

- **Status:** Proposed
- **Date:** 2026-11-24
- **Deciders:** Proposed by one team member; the team decides in the merge request
- **Supersedes:** [PDR-002](PDR-002-discovery-first.md) (discovery-first), once accepted
- **Related concepts:** [Prompt injection and untrusted input](../../learning/SECURITY_ENGINEERING.md)

## Context

[PDR-002](PDR-002-discovery-first.md) starts every quiz with a mixed round across Backend,
Frontend and DevOps, and lets the app pick the user's area.

The persona (Lukas Brandt, junior full-stack developer aiming for a mid-level frontend role)
shows the opposite need:

- His main frustration is **context overload**: one session mixes React, SQL and Docker.
- Sessions are too long; he has little time and wants **one topic at a time**.
- Questions are vague; he is **not told how detailed an answer should be**.
- He gets a level but **not how it was reached** or what was missing.
- He already knows his target: *"Tell me how far I am from mid-level, and exactly what I need
  to learn next."*

PDR-002 lists this as its own reason to revisit: "testers find the mixed round confusing".
PDR-001 and PDR-002 also disagree: PDR-001 says the user picks a category, PDR-002 says they do
not.

## Problem

How does the user start an assessment, and what is the result measured against?

## Alternatives considered

### Option A: Discovery first (PDR-002 as written)
- Pros: one tap to start; helps users who do not know their area.
- Cons: mixes topics in one session, which is the persona's main frustration; the result is
  "strongest area", not "distance to my target".

### Option B: The user picks a category (the original concept)
- Pros: simple; one area per session.
- Cons: a category like "Frontend" still mixes many technologies; no target to compare against.

### Option C: Goal + single-technology Drills
- Pros: matches the persona's needs (short, one topic, measured against a target); each result
  is easy to explain; Drills can be repeated over time to show progress.
- Cons: needs a rubric that says what each level means for each role and technology; more
  screens (Goal setup, Skill Card) than a single quiz.

## Decision

Option C.

1. **Goal.** When signing up, the user sets a Goal: a **role and a level** (for example
   "Frontend, Mid-level"). The Goal can be changed later.
2. **Drill.** Every assessment is a **Drill on one technology** (for example React). No mixed
   rounds. A Drill is short; the exact number of questions is open.
3. **Answer depth.** Every question shows the **expected answer depth** (for example "one
   sentence", "a short explanation", "explain with an example").
4. **Pass.** The user can **Pass** on a question. A Pass counts as a missing answer (team decision 2026-11-25: it lowers the level and the confidence), and
   is listed in the result.
5. **Result.** The result shows:
   - the level for that technology (for example "React: Junior+"),
   - the level the Goal needs for that technology,
   - **2–3 "learn next" items**, each with the answer or Pass it comes from,
   - a **confidence** (a short Drill gives limited evidence, and the result says so).
6. **Suggestions, not decisions.** The app suggests the next Drill from the Goal, and from GitHub
   or the CV if the user gave them. The user can always pick a different technology.
7. **One rule for every input.** GitHub, the CV and job ads may **suggest topics and shape
   questions. Only the user's answers set the level.** (Extends point 2 of
   [PDR-001](PDR-001-cv-input.md) to every input.)
8. **Skill Card.** Results are collected on the user's Skill Card, which shows the Goal as an
   outline and the levels reached so far.

### Scope of the first release

| First release | Later, each with its own decision |
| ------------- | --------------------------------- |
| Goal, Drills, answer depth, Pass, result with "learn next" | Resume Report ([PDR-004](PDR-004-resume-report.md)) |
| Basic Skill Card (Goal outline and Drill results) | GitHub suggestions (also needs a TDR: external API, rate limits) |
| Roles: Frontend, Backend, DevOps | Job Trial (paste a job ad, get a technical fit) |
| The user picks technologies by hand or from a short list | Training Plan |
| | Non-developer roles (for example product manager with Jira, Confluence, Notion) |

## Advantages

- Fixes all four persona frustrations: one topic, short sessions, clear answer depth, results
  with reasons.
- The result answers the persona's question directly: distance to the Goal and what to learn next.
- Each Drill is small, so prompts are simpler and easier to test than a mixed round that must
  pick an area.
- Removes the conflict between PDR-001 and PDR-002.

## Disadvantages

- Needs a **level rubric** per role and technology before Goal comparison can work (see open
  questions). Without it the AI would invent the gap.
- More screens than the original concept: Goal setup, Drill picker, Skill Card.
- A user new to the field must still set a Goal. Suggestions and a short role list should make
  this easy, but it is one more step than PDR-002.
- One short Drill gives low confidence; users may need several Drills for a stable picture.

## Consequences

- **Data:** the user account stores the Goal; Drill results are stored per technology (fits
  [TDR-002](../technical/TDR-002-database-selection.md)).
- **Question format:** each question includes the technology, a difficulty and the expected
  answer depth. A Pass is a valid answer type.
- **Result JSON:** technology, level, Goal level, confidence, and "learn next" items that each
  cite an answer or Pass. The validator from [TDR-005](../technical/TDR-005-llm-backend.md) checks
  the citations.
- **Prompts:** one prompt per technology (or per role with a technology parameter); the
  discovery prompt from PDR-002 is no longer needed.
- **Frontend:** Goal setup, a Drill picker with suggestions, the Drill screen and the Skill Card.
- **Docs:** the concept page changes (Goal instead of category picker), and PDR-002 is marked
  Superseded when this is accepted.

## Open questions

- **Level rubric (needed first):** for each role, which technologies count, and what does each
  level (Junior, Junior+, Mid-level, ...) mean for each one? This answers the persona's question
  *"What exactly separates junior from mid-level?"*. Own PDR or a doc page.
- How many questions does a Drill have? (Proposed: about 6.)
- How is confidence shown: low / medium / high, or a number?
- Which technologies does each role offer in the first release?

## Revisit when

- Testers say a Drill is too short to trust the level. Then make Drills longer or combine
  several Drills into one level per role.
- Many users do not know which Goal to set. Then add a short optional "help me choose" step,
  without going back to mixed sessions.
- The rubric turns out to be too costly to write for all roles. Then cut the roles in the first
  release.

## Implementation notes (2026-11-24, first release built for review)

Built for the team to try before deciding. Choices made for the open questions (each can change):

- **Drill length (changed 2026-11-25):** the user chooses 8, 10 or 12 questions; 8 is the default
  (before: always 6). The developer who tried the build found 6 too few. Trade-off: this goes
  against the persona's "sessions are too long" pain point and costs more model calls, so the
  team should confirm it. Drills started from the Skill Card use the default.
- **Spare turns (2026-11-25):** repeated questions and "Previous question" share 6 per Drill.
  When they are used up, the next message counts as the answer and going back is refused.
  One shared limit was chosen over a cap per question, which would leave "Previous question" open.
- **Pass (team decision 2026-11-25):** a Pass counts as a missing answer, so it lowers the level and
  the confidence. With a Pass the confidence cannot be "high"; with a quarter or more passed the level
  is at most Mid-level; with half or more passed it is at most Junior and the confidence "low";
  all passed means Beginner. The validator enforces this.
- **Confidence:** low / medium / high.
- **Rubric:** a first draft exists for every catalog technology (`assessment/technology-rubrics.md`,
  written by the AI assistant at the team's request, still to be reviewed by the team): what Junior,
  Mid-level and Senior answers look like. It is stored per technology in `assessment_template`.
- **Roles and technologies:** Frontend, Backend, DevOps with the technologies of `TopicCatalog`;
  any catalog technology can be drilled.
- Login is required (TDR-003); the Goal is stored on the account.
- Not built (later): GitHub suggestions, Resume Report (PDR-004), Job Trial, Training Plan. Those
  screens still show mock data.

## Changes of 2026-11-26 (Design v3, for the team review)

- **Drill length:** the 8 / 10 / 12 choice is no longer shown; the New Drill screen always sends
  **10 questions** (about 15 minutes). The backend still accepts 8, 10 or 12. See
  [PDR-005](PDR-005-design-v3.md) point 9.
- **Several technologies per setup:** one Drill per technology, the next one started from the
  Result page ([PDR-005](PDR-005-design-v3.md) point 8). Still one technology per session.
- **Roles:** Product Manager is now a first-release role, and an AI tools group is offered for
  every role ([PDR-005](PDR-005-design-v3.md) point 10). The scope table above is out of date on
  this row.
- **GitHub suggestions:** a first version is built: a one-time pop-up reads public repositories and
  suggests technologies, no level, nothing stored ([TDR-007](../technical/TDR-007-github-in-browser.md)).
- **Question format:** some questions are multiple choice, answer depth "choose one"
  ([PDR-006](PDR-006-choice-questions.md)).
- **Resume Report** (PDR-004) is built; Job Trial and Training Plan are still mock.
- **Open questions answered in their own records:** the level rubric and confidence in
  [PDR-007](PDR-007-levels-and-rubric.md); how the Skill Card picks a result in
  [PDR-008](PDR-008-skill-card.md).
