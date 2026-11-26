-- Multiple-choice questions: the options of a choice question, as a JSON array of strings.
-- Null for written questions and for every other kind of entry. Adding a column does not update
-- existing rows, so the append-only trigger on PostgreSQL (db/postgres) is unaffected.
ALTER TABLE transcript_entry ADD COLUMN choice_options VARCHAR(4000);
