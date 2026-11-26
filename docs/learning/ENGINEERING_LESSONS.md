# Engineering lessons

Real lessons from this project. Add new entries at the top.

## 2026-11-26: The model ignores "you may"; the server has to say "you must"

**What happened.** The interviewer prompt said it *may* ask multiple-choice questions. With the
real model almost none came. The same thing had happened with difficulty: the model never escalated
to Senior until the server named the next difficulty.

**Lesson.** When the flow matters, the server decides it (which question is multiple choice, which
difficulty comes next), tells the model exactly, checks the reply and asks once more if it was
ignored. A soft rule in a prompt is a wish, not a control. See
[PDR-006](../decisions/product/PDR-006-choice-questions.md).

## 2026-11-25: A fixed number of questions does not limit model calls

**What happened.** A Drill had a fixed number of questions, but repeated non-answers and "Previous question"
each called the model without counting a new question. Found by reading the code, reproduced
with tests and fixed the same day with one shared limit.

**Lesson.** Cap the thing that costs money (model calls), not only the thing the user sees
(questions). See [the stress test](../planning/brainstorming.md) and [TDR-006](../decisions/technical/TDR-006-domain-model.md).

## 2026-11-25: Parallel work built two domain models

**What happened.** The course entities and the Drill tables were built at the same time on
copies of one branch; both ended up in the schema.

**Lesson.** Agree on the data model before two people build on it.

## 2026-11-23: A folder rename on a shared branch broke a parallel branch

**What happened.** `java-project/` was renamed to `backend/` and pushed straight to `dev`.
At the same time, the `devops/docker` branch added a Dockerfile, `docker-compose.yml` and
`.gitlab-ci.yml` that all pointed at `java-project/`. Merging needed conflict resolution
and path fixes.

**Lesson.** Structural changes (renames, moved folders, shared config) affect everyone's open
branches. Announce them, do them early, and merge through an MR so others see them coming.

## 2026-11-23: A hard-coded backend URL broke a configurable port

**What happened.** The frontend API client defaulted to `http://localhost:8080`. With
`PORT=3000 docker compose up`, the page loaded on port 3000 but still called 8080.

**Lesson.** Let the infrastructure route requests (relative `/api` + proxy) instead of
baking environment details into the frontend build. See [TDR-004](../decisions/technical/TDR-004-api-design.md).

## 2026-11-23: Template tests keep testing the template

**What happened.** `App.test.jsx` checked for the Vite template text "Get started". After
the template page was replaced, the test would have failed in CI.

**Lesson.** When removing generated boilerplate, search for tests and config that depend on it.

## Questions to revisit

- What is the domain model of `estimate`? Needed to design the tables for [TDR-002](../decisions/technical/TDR-002-database-selection.md).
- Do we need roles, and what may each role do? Left open in [TDR-003](../decisions/technical/TDR-003-authentication-strategy.md).
- What error response format should the API use?
- What does each level mean for each role and technology (the level rubric)? Needed before Goal
  comparison can work in [PDR-003](../decisions/product/PDR-003-goal-and-drills.md).

## Misconceptions corrected

(none recorded yet)
