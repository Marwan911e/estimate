# PDR-007: Level scale, rubric and how a level is set

- **Status:** Proposed (documents what is built; the rubrics are AI-written drafts)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Answers:** the "level rubric" open question of [PDR-003](PDR-003-goal-and-drills.md)
- **Related:** [TDR-006](../technical/TDR-006-domain-model.md) (where the rubric is stored),
  [TDR-005](../technical/TDR-005-llm-backend.md) (validated results)

## Context

[PDR-003](PDR-003-goal-and-drills.md) left its most important question open: *what does each level
mean for each technology?* Without an answer, "Mid-level" means whatever the model thinks it means,
and two people with the same answers may get different levels (E12 in
[brainstorming.md](../../planning/brainstorming.md)). The code has since answered it in several places:
`Goal.LEVELS`, `default-rubric.md`, `technology-rubrics.md`, `EvaluationValidator` and the evaluator
prompt. This record collects those rules in one place.

## Problem

Which levels exist, what does each one mean, and which rules does a result have to follow?

## Alternatives considered

### Option A: One generic level description for all technologies
- Pros: short; one text to review.
- Cons: "Mid-level in SQL" and "Mid-level in Docker" need different evidence; the model fills the
  gap itself (E12).

### Option B: Generic scale + a short section per technology, plus server-checked rules
- Pros: the evaluator gets concrete topics per band; the rules that matter most (Pass, citations)
  do not depend on the model obeying.
- Cons: 67 technology sections to write and review; drafts were written by the AI assistant.

### Option C: Fixed question pool with right answers and scores
- Pros: fully repeatable.
- Cons: a large question bank to write; loses the adaptive interview.

## Decision

Option B.

### The scale

Six levels, lowest first: **Beginner, Junior, Junior+, Mid-level, Mid-level+, Senior**. A "+"
means solid at one level with some evidence of the next. A Goal can aim at **Junior, Mid-level or
Senior** only. Confidence is **low, medium or high**.

| Level | What the answers show (`default-rubric.md`) |
|-------|-------------------------------------------|
| Beginner | few basic terms; answers mostly missing or wrong |
| Junior | basic concepts correct in simple words; struggles with "why" and trade-offs |
| Junior+ | solid Junior, some reasons or examples at Mid-level difficulty |
| Mid-level | concepts with reasons and examples, common pitfalls and alternatives |
| Mid-level+ | solid Mid-level, some trade-offs or edge cases at Senior difficulty |
| Senior | trade-offs, edge cases, performance and design decisions with confidence |

### The rubric per technology

- Every one of the **67 catalog technologies** (Backend, Frontend, DevOps, Mobile, Product Manager,
  AI tools, Fundamentals) has a section in `assessment/technology-rubrics.md` with what Junior,
  Mid-level and Senior answers cover. Example: SQL Mid-level = HAVING, CTEs, indexes,
  normalization, transactions, NULL behaviour, window functions.
- The evaluator gets the generic scale plus that section. The interviewer and the candidate never
  see it.
- The rubric is copied into the technology's `assessment_template` row on first use. A row edited by
  hand is never overwritten, so the team can refine a rubric in the database.

### Rules every result must follow (enforced by `EvaluationValidator`)

1. Level and confidence are values from the lists above.
2. Up to 6 strengths and up to 6 gaps, each **citing an asked question**.
3. **2 or 3 "learn next" items**, each citing a question and saying whether it comes from an answer
   or a Pass.
4. A Pass is never a strength.
5. **Pass caps:** any Pass, confidence cannot be high; a quarter or more passed, at most Mid-level;
   half or more passed, at most Junior and confidence low; all passed, Beginner.
6. A summary of 1 to 600 characters that does not quote the hidden prompt.

A result that breaks a rule is sent back once with the list of problems, then marked `FAILED`
(the user can retry).

### Rules the model is asked to follow, but the server does not check

- Correct **multiple-choice** answers alone do not lift the level above Mid-level
  ([PDR-006](PDR-006-choice-questions.md)). Prompt only.
- A level comes from the answers only, never from the Goal, the CV or GitHub (PDR-003 point 7).

### Levels from other sources

- **Resume Report:** a held-up claim on a catalog technology is capped at **Mid-level** with
  confidence **low** ([PDR-004](PDR-004-resume-report.md)).
- **GitHub:** sets no level ([TDR-007](../technical/TDR-007-github-in-browser.md)).

## Advantages

- One written meaning per level and technology, which answers the persona's *"what separates
  junior from mid-level?"*.
- The rules that protect fairness (Pass, citations) are checked by code, not hoped for.
- Rubrics can be improved per technology without a release.

## Disadvantages

- All 67 rubric sections are AI-written drafts that nobody on the team has reviewed yet.
- The Goal level counts for every technology of the role (`Goal` comment: "until there is a level
  rubric"). A Mid-level frontend Goal asks for Mid-level in Accessibility as well as in React.
- The choice-answer cap depends on the model obeying.
- The same answers can still give slightly different levels between runs; nothing measures how
  often.

## Consequences

- Rubric changes are content changes in `technology-rubrics.md` (new templates) or in the
  database (existing ones). A changed file does not update a template already created with an
  older technology rubric. Only templates that still hold the generic default are upgraded.
- Adding a catalog technology needs a rubric section; without one it falls back to the generic
  scale.

## Open questions

- Who reviews the rubrics, and in which order? (Start with the featured technologies of each role.)
- Should the Goal level differ per technology (for example Mid-level React, Junior Accessibility)?
- Enforce the choice-answer cap in the validator? That needs the choice flag in the evaluation
  input, which `InterviewFinishedEvent` already carries.

## Revisit when

- Testers find the levels inconsistent between runs or between technologies.
- The team has reviewed the rubrics. Then mark this Accepted.
