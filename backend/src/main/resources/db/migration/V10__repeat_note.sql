-- The interviewer's short remark when it asks a question again because the last message was not an
-- answer (REPEAT entries only, null otherwise). Shown to the candidate, never sent to the evaluator.
-- Adding a column does not update existing rows, so the append-only trigger on PostgreSQL is unaffected.
ALTER TABLE transcript_entry ADD COLUMN note VARCHAR(300);
