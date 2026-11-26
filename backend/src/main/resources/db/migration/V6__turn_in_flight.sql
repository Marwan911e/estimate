-- S15: the model call runs outside the database transaction. While the interviewer answers, the Drill
-- is marked "turn in flight" (a token and a start time), so a second turn is rejected instead of
-- waiting on a row lock. A mark older than the turn timeout is ignored (the server died mid-call).
ALTER TABLE interview_session ADD COLUMN turn_token UUID;
ALTER TABLE interview_session ADD COLUMN turn_started_at TIMESTAMP WITH TIME ZONE;
