-- Multiple-choice questions: the option the interviewer named as correct, so the server grades the
-- candidate's pick itself instead of trusting the model's "strong"/"weak" label (audit 2026-11-26).
-- Server-only: never sent to the browser. Null for written questions, other entry kinds and older rows.
-- Adding a column does not update existing rows, so the append-only trigger (db/postgres) is unaffected.
ALTER TABLE transcript_entry ADD COLUMN correct_option VARCHAR(200);
