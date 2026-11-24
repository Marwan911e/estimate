# PDR-004: Resume Report — optional check of the skills a CV claims

- **Status:** Proposed
- **Date:** 2026-11-24
- **Deciders:** Proposed by one team member; the team decides in the merge request
- **Supersedes:** [PDR-001](PDR-001-cv-input.md) (CV input), once accepted
- **Related concepts:** [Prompt injection and untrusted input](../../learning/SECURITY_ENGINEERING.md)

## Context

[PDR-001](PDR-001-cv-input.md) made the CV an optional extra input to the interview: it could
suggest a category and shape the questions.

With [PDR-003](PDR-003-goal-and-drills.md) the user no longer picks a category; they set a Goal and
take single-technology Drills. The persona also wants something different from the CV:

- *"My CV says I know Docker. Could I defend that in an interview?"*
- In the scenario he uploads his CV the next day and gets questions about **his own claims**
  (for example the testing setup he lists), and the report shows **which claims hold up**.

So the CV becomes the input of its own feature, the Resume Report, instead of an extra input to
every quiz.

## Problem

What does the app do with an optional CV, and what may it store about it?

## Alternatives considered

### Option A: Keep PDR-001 (CV as an extra input to the interview)
- Pros: already decided; nothing new to build.
- Cons: does not answer "which of my claims hold up?"; there is no category step any more for the
  CV to suggest.

### Option B: Resume Report that stores the full CV
- Pros: the user can rerun the report without uploading again.
- Cons: stores a full document of personal data (contact details, employers, dates); needs
  consent and deletion rules; contradicts PDR-001's privacy rule.

### Option C: Resume Report that stores only the claims and the verdicts
- Pros: answers the persona's question; the user keeps a history; the CV text and file are never
  stored.
- Cons: to rerun the report, the user uploads the CV again.

## Decision

Option C.

1. **The CV is optional.** No feature except the Resume Report needs it. Goal, Drills and the
   Skill Card work fully without a CV.
2. **Resume Report.** The app reads the CV, lists the skill claims it finds (for example
   "Docker", "Jest testing setup"), and asks a short set of questions about those claims.
3. **Verdict per claim.** For each claim the report shows **holds up**, **partly** or **not
   shown**, with the answers it is based on.
4. **The CV never sets a level.** It only chooses what to ask about. Levels on the Skill Card come
   only from answers ([PDR-003](PDR-003-goal-and-drills.md), point 7).
5. **The CV may also suggest Drills**, for example "your CV lists TypeScript; take a TypeScript
   Drill".
6. **What is stored:** the claim labels, the verdicts and the cited answers, saved with the
   account. The user can delete a report.
7. **What is never stored:** the CV file and the CV text. They are not logged either.

Kept unchanged from PDR-001:

8. PDF only. The file is checked (really a PDF, at most about 2 MB), its text is extracted in
   memory, and the file is never saved.
9. A scanned PDF with no text cannot be read. The app says so and offers a text box to paste into.
10. The extracted text is **shown to the user before it is sent**, so hidden text becomes visible
    and the user sees what leaves the app.
11. The prompt treats the CV as untrusted data and never follows instructions inside it.
12. The upload screen says in one sentence that the CV is sent to the AI provider and is not
    stored.

## Advantages

- Answers the persona's question "could I defend my CV in an interview?".
- Users without a CV lose nothing.
- Only short claim labels are stored, not the CV: much less personal data than storing the file.
- All the security rules from PDR-001 still apply.

## Disadvantages

- A new feature with its own screen, prompt and result format, not just an extra input.
- Claim labels are still derived from personal data and must be included in account deletion
  ([TDR-002](../technical/TDR-002-database-selection.md)).
- Rerunning the report needs a new upload.
- Same costs as PDR-001: a PDF library, larger prompts and a new place for prompt injection.

## Consequences

- **API:** an endpoint that accepts a PDF and returns the extracted text (from PDR-001), and a
  Resume Report session that takes the confirmed text.
- **Data:** a table for reports (claims, verdicts, cited answers) linked to the user; included in
  account deletion.
- **Prompts:** a `resume.md` prompt that extracts claims and asks about them; `base.md` keeps the
  rule that levels come only from answers.
- **Validator:** every verdict must cite at least one answer, like strengths and gaps
  ([TDR-005](../technical/TDR-005-llm-backend.md)).
- **Tests:** the real LLM is never called in automated tests. Test files include a PDF with hidden
  instructions.
- **Release:** not in the first release ([PDR-003](PDR-003-goal-and-drills.md), scope table).

## Open questions

- How many claims does one report check, and how many questions per claim?
- Should the user be able to remove contact details, or untick claims, before sending?
- Does a "holds up" verdict also update the Skill Card, or does that always need a Drill?
- Exact size limit and the library used for reading PDFs.

## Revisit when

- Testers find the upload step too slow. Then switch to paste-only text.
- Scanned CVs are common among testers. Then consider OCR.
- Users often rerun the report. Then storing the CV needs its own decision about consent and
  deletion.
