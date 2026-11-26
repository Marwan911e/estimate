-- Share Skill Card: one public link per user. The token is the only key a viewer has (128 bits, base64url).
-- Turning sharing off deletes the row; turning it on again makes a new token. Deleting the account deletes the row.
CREATE TABLE skill_card_share (
    owner_id    UUID          PRIMARY KEY REFERENCES app_user (id) ON DELETE CASCADE,
    token       VARCHAR(43)   NOT NULL,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT skill_card_share_token UNIQUE (token)
);
