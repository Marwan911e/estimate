# PDR-006: Multiple-choice questions in the Drill

- **Status:** Proposed (built for review)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Amends:** [PDR-003](PDR-003-goal-and-drills.md) (question format and answer depth)
- **Related:** [TDR-005](../technical/TDR-005-llm-backend.md) (validated results),
  [Engineering lessons](../../learning/ENGINEERING_LESSONS.md)

## Context

Every Drill question was written: the candidate typed an answer of the shown depth ("one
sentence", "a short explanation", "explain with an example"). A 10-question Drill of typed answers
is tiring, and the persona already finds sessions too long. Some knowledge (which hook, which
command, which status code) is quicker to check by recognition.

## Problem

Should a Drill mix in multiple-choice questions, and if so, how much may they count for the level?

## Alternatives considered

### Option A: Written questions only (as before)
- Pros: every answer shows real understanding; one question format to build and validate.
- Cons: slow and tiring; every question needs typing.

### Option B: The model may ask choice questions when it likes
- Pros: simple prompt change.
- Cons: tried with the real model: it asked almost none. The rule had no effect.

### Option C: The server names which questions are multiple choice
- Pros: a predictable mix; the server stays in control of the flow, as it already is for the
  difficulty.
- Cons: a fixed pattern; one more rule the server must enforce (and retry when ignored).

## Decision

Option C.

1. **Questions 2, 5, 8 and 11 are multiple choice**, unless that question is at Senior difficulty.
   The others stay written. With 10 questions that is 4 choice questions at most (fewer when the
   Drill climbs to Senior).
2. **3 or 4 short options, exactly one correct.** The depth shown is "choose one".
3. **The server checks the options.** An unusable choice question (fewer than 3 or more than 4
   options, duplicates, blanks, options over 120 characters) becomes a written question instead of
   breaking the Drill. If the model writes a written question where a choice one was due, the
   server asks it once more.
4. **The answer must be one of the options, or a Pass.** Anything else gets 400.
5. **Choice answers are weaker evidence.** The evaluator is told a correct pick shows recognition
   only, and that **correct choice answers alone never lift the level above Mid-level**; a higher
   level needs written answers that show it. This is a **prompt rule only**: `EvaluationValidator`
   does not check it, unlike the Pass caps (see [PDR-007](PDR-007-levels-and-rubric.md)).
6. **Clearer repeats (same release).** When the candidate asks what a question means, the
   interviewer asks it again in clearer words, without a hint. If the model repeats it word for
   word, the server asks once more.

## Advantages

- Shorter, less tiring Drills without fewer questions.
- Guessing should not reach Senior: the evaluator is told to cap it (not yet checked by the server).
- The flow stays server-owned, which is easier to test than a prompt suggestion.

## Disadvantages

- A choice question can be guessed (25-33 %). The evaluator rule limits the damage but cannot
  remove it.
- The fixed positions (2, 5, 8, 11) are predictable.
- Writing good wrong options is harder for the model than writing a question; option quality has
  only been checked by hand.

## Consequences

- **Data:** migration `V8__choice_questions.sql` adds `transcript_entry.choice_options` (JSON
  array, null for written questions). Adding a column does not touch existing rows, so the
  append-only trigger is unaffected.
- **API:** the session view returns the options with a question; the Drill screen shows buttons
  instead of a text box.
- **Prompts:** `drill-interviewer.md` describes the choice format; `evaluator-system.md` has the
  weaker-evidence rule.
- **Tests:** `InterviewFlowTest` covers valid, unusable and ignored choice questions and the
  option check on answers.

## Open questions

- Is the Mid-level cap right, or should choice answers count even less?
- Enforce the cap in `EvaluationValidator`? The evaluation input already marks choice questions
  (`options` in `InterviewFinishedEvent`).
- Keep fixed positions, or let the server pick them at random?

## Revisit when

- Testers say the choice questions are too easy or too predictable.
- Results with many correct choice answers look inflated next to written-only Drills.
