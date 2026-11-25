# TDR-006: One assessment domain model

- **Status:** Accepted (team review pending)
- **Date:** 2026-11-25
- **Deciders:** developer (Option C approved 2026-11-25); team review in the merge request
- **Related concepts:** [Engineering lessons](../../learning/ENGINEERING_LESSONS.md)

## Context

The database holds two models of the same thing.

| Course slide (story S1, `assessment` package) | Running app (`interview`, `evaluation`) |
|------------------------------------------------|------------------------------------------|
| `assessment_template` (topic, hidden rubric, max turns) | `TopicCatalog` in code, rubric in `evaluator-system.md`, 8, 10 or 12 questions chosen by the user |
| `question_definition` (starting scenarios) | none: the interviewer writes every question |
| `assessment_session` | `interview_session` |
| `transcript_log` (no database protection) | `transcript_entry` (append-only trigger) |
| `evaluation_scorecard` | `evaluation` |

Only the right-hand column is used at runtime. The `assessment` package has repository tests
and no service or controller.

## Problem

Which model does the app keep, without losing what the course model asks for?

## Alternatives considered

### Option A: Keep the running model, delete `assessment`
- Pros: smallest change; one model.
- Cons: rubric and turn budget stay in code and prompt files; drops entities the course presents.

### Option B: Move the app to the slide model
- Pros: matches the course ER model exactly.
- Cons: rewrites working interview and evaluation code; `transcript_log` has no question number,
  depth or entry kind, so Pass, Previous and repeats need new columns anyway.

### Option C: Keep the running model, adopt the two blueprint entities
- Pros: rubric, turn budget and scenarios become data per technology; drops only the three
  duplicate tables; working code stays.
- Cons: names differ from the slide for session, transcript and result; needs seed data.

## Decision

**Option C**, approved by the developer. Implemented: `assessment.service.AssessmentTemplateService`, migration `V5__one_domain_model.sql`.

## Advantages

- One place for each fact.
- A template per technology is where the level rubric (PDR-003 open question) can live.

## Disadvantages

- The team must explain the naming difference to the course.
- Template content must be written and versioned.

## Consequences

- A technology without a template gets one with the default rubric on first use (no seed script).
  The template row is the place to refine the rubric; `maxTurns` is the turn budget of a default Drill (8 questions + spare turns; longer Drills keep the same spare turns)
  (questions plus spare turns for repeats and "Previous question"), copied to `interview_session.max_turns` at start.

- A Flyway migration drops `assessment_session`, `transcript_log` and `evaluation_scorecard`
  (empty today: nothing writes to them).
- `interview` and `evaluation` read the template through a public service of the owning feature.
- Security: the rubric stays server-side and must never appear in a DTO.
- Performance and scale: one extra read per Drill; no relevant effect at this size.

## Revisit when

- The course requires the slide model by name.
- Questions should come from a fixed pool instead of being generated.
