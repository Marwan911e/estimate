-- Resume Report (PDR-004): the CV text, the technical claims found in it, the questions asked about each
-- claim, the user's answers and the verdicts. All of it belongs to the account and is deleted with it
-- (ON DELETE CASCADE from the report; the resume feature removes the reports of a deleted account).
CREATE TABLE resume_report (
    id            UUID          PRIMARY KEY,
    owner_id      VARCHAR(64)   NOT NULL,
    cv_text       VARCHAR(20000) NOT NULL,           -- the text the user confirmed (never the PDF file)
    status        VARCHAR(20)   NOT NULL,            -- AWAITING_ANSWERS, EVALUATING, DONE, FAILED
    model         VARCHAR(80)   NOT NULL,
    error         VARCHAR(500),
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    submitted_at  TIMESTAMP WITH TIME ZONE,
    completed_at  TIMESTAMP WITH TIME ZONE
);
CREATE INDEX resume_report_owner ON resume_report (owner_id, created_at);

CREATE TABLE resume_claim (
    id             UUID          PRIMARY KEY,
    report_id      UUID          NOT NULL REFERENCES resume_report (id) ON DELETE CASCADE,
    seq            INTEGER       NOT NULL,
    technology     VARCHAR(40),                      -- catalog name, or empty when the claim is not a catalog technology
    label          VARCHAR(200)  NOT NULL,           -- the claim, as a short skill statement
    claimed_level  VARCHAR(20),                      -- what the CV implies: Junior, Mid-level, Senior
    verdict        VARCHAR(20),                      -- HOLDS_UP, PARTLY, NOT_SHOWN (null until evaluated)
    assessed_level VARCHAR(20),                      -- the level the answers show
    feedback       VARCHAR(600),
    cited          VARCHAR(60),                      -- question numbers the verdict is based on, e.g. "1,2"
    CONSTRAINT resume_claim_order UNIQUE (report_id, seq)
);

CREATE TABLE resume_question (
    id             UUID          PRIMARY KEY,
    claim_id       UUID          NOT NULL REFERENCES resume_claim (id) ON DELETE CASCADE,
    seq            INTEGER       NOT NULL,
    question_text  VARCHAR(400)  NOT NULL,
    answer         VARCHAR(2000),                    -- null = skipped
    CONSTRAINT resume_question_order UNIQUE (claim_id, seq)
);
