-- Accounts (TDR-003) with their Goal (PDR-003), and the extra Drill data.

-- account feature
CREATE TABLE app_user (
    id             UUID         PRIMARY KEY,
    username       VARCHAR(40)  NOT NULL,
    password_hash  VARCHAR(100) NOT NULL,           -- BCrypt, never the password itself
    github         VARCHAR(40),                     -- optional; only suggests topics, never sets a level
    goal_role      VARCHAR(20),                     -- Frontend, Backend, DevOps
    goal_level     VARCHAR(20),                     -- Junior, Junior+, Mid-level, Mid-level+, Senior
    created_at     TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT app_user_username UNIQUE (username)
);

-- interview feature: a session is now a Drill on one technology (stored in "topics"),
-- measured against the Goal level the user had when it started.
ALTER TABLE interview_session ADD COLUMN goal_role VARCHAR(20);
ALTER TABLE interview_session ADD COLUMN goal_level VARCHAR(20);

-- Every question states how detailed the answer should be, and how hard it is.
ALTER TABLE transcript_entry ADD COLUMN depth VARCHAR(40);
ALTER TABLE transcript_entry ADD COLUMN difficulty VARCHAR(20);

-- evaluation feature: results are collected per technology on the Skill Card.
ALTER TABLE evaluation ADD COLUMN technology VARCHAR(40);
CREATE INDEX evaluation_owner ON evaluation (owner_id, technology);
