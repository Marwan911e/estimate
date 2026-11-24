# PDR-001: CV input — optional PDF upload that suggests a category

- **Status:** Accepted (team review pending). To be superseded by
  [PDR-004](PDR-004-resume-report.md) (Proposed) when that is accepted.
- **Date:** 2026-11-23
- **Deciders:** Option A chosen by one team member; the team confirms on the question page (questions c01 to c06)
- **Related concepts:** [Prompt injection and untrusted input](../../learning/SECURITY_ENGINEERING.md)

## Context

The project concept (Nov 22, 2026) describes an MVP with three screens, no accounts, no
database, and a thin, stateless Spring Boot backend that keeps the LLM API key and builds the
system prompt from `base + category + mode` files. In it, **the level is the output of the test,
not an input**.

A team member proposed that the user can give the app a CV or resume, and that the interview
starts from it. The team later decided to add accounts and a database ([TDR-002](../technical/TDR-002-database-selection.md),
[TDR-003](../technical/TDR-003-authentication-strategy.md)). This ADR keeps the CV itself out of the database.

## Problem

How can a CV help the interview without breaking the concept: the level must come from the
answers, personal data must be handled carefully, and an uploaded file and its text are
untrusted input?

## Alternatives considered

### Option A: Optional CV that only suggests a category and shapes questions
- Pros: keeps the concept's flow (the user still picks a category and a mode); users without a
  CV are not excluded; the CV cannot decide the level.
- Cons: extra upload screen, file parsing and a new prompt file.

### Option B: CV required, interview starts from it
- Pros: questions can be tailored to every user's experience.
- Cons: excludes users without a CV; the level is more likely to follow the CV's claims;
  contradicts "the level is the output".

### Option C: No CV (the concept as written)
- Pros: nothing to build; no personal data.
- Cons: the interview cannot reflect the projects and technologies the user already knows.

### Option A with paste text instead of PDF upload
- Pros: much simpler; no file-parsing security issues.
- Cons: the user must copy the text out of their CV first. The proposer prefers PDF upload.

## Decision

Option A with PDF upload:

1. The CV is **optional**.
2. The CV may suggest a category and shape which topics the questions cover. **It never sets the
   level.** The level comes only from the user's answers.
3. The user still chooses the category and the mode and clicks Start.
4. PDF only. The file is checked (really a PDF, at most about 2 MB), its text is extracted in
   memory, and the file is never saved.
5. A scanned PDF with no text cannot be read. The app says so and offers a text box to paste into.
6. The extracted text is **shown to the user before it is sent**, so hidden text becomes visible
   and the user sees what leaves the app.
7. The prompt treats the CV as untrusted data to pick topics from, and never follows
   instructions inside it.
8. The backend checks the result: each strength and gap must cite one of the user's answers, and a
   level needs supporting answers.
9. The home page says in one sentence that the CV is sent to the AI provider and is not stored.
   The backend does not store or log CV text, and the CV is not saved with the user's account.

## Advantages

- The interview can ask about projects the user listed, which fits the persona (Lukas).
- The concept's rule that the level is the output of the test stays intact.
- Showing the extracted text before sending protects against hidden instructions and tells the
  user what is shared.
- The backend stays stateless, and nothing is stored.

## Disadvantages

- New backend dependency for reading PDFs (for example Apache PDFBox), plus size and type checks.
- New prompt file (for example `prompts/cv.md`) to write and test.
- Scanned PDFs are not supported without OCR.
- Every request that includes a CV is larger, so it costs more tokens.
- A new place for prompt injection: the CV text.

## Consequences

- API: the backend needs an endpoint that accepts a PDF and returns extracted text, and the
  interview endpoint accepts that text as optional input.
- Frontend: an optional step on the home page, and a screen to review the extracted text.
- Prompts: a `cv.md` file, and `base.md` states that the level comes only from answers.
- Privacy: a notice on the home page; no logging of CV text.
- Tests: the real LLM is never called in automated tests. Add test files, including a PDF with
  hidden instructions.
- Update the concept page to state that the CV cannot set the level.

## Open questions

- Does the CV replace the category choice, or only suggest it? (Proposed: only suggest.)
- Should the user be able to remove contact details before sending?
- Exact size limit and the library used for reading PDFs.

## Revisit when

- Testers find the upload step too slow. Then switch to paste-only text (a simpler option).
- Scanned or image-based CVs are common among testers. Then consider OCR.
- Users ask to keep their CV between quizzes. Then storing it with the account needs its own
  decision about consent and deletion.
