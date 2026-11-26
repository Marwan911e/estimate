-- TDR-006 Option C: one domain model. The running tables (interview_session, transcript_entry,
-- evaluation) stay. The blueprint tables stay too (assessment_template, question_definition) and now
-- hold the rubric, the turn budget and the starting scenarios per technology.
-- The three duplicate tables were never written to.
DROP TABLE evaluation_scorecard;
DROP TABLE transcript_log;
DROP TABLE assessment_session;

-- One template per technology (the topic is the catalog name).
ALTER TABLE assessment_template ADD CONSTRAINT assessment_template_topic UNIQUE (topic);

-- Turn budget of a Drill: questions plus spare turns (repeats and "Previous question").
-- Copied from the template when the Drill starts, so a later template change cannot alter a running Drill.
ALTER TABLE interview_session ADD COLUMN max_turns INTEGER NOT NULL DEFAULT 12;
