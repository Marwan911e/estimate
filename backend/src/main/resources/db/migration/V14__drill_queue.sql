-- The technologies waiting after the current Drill (E15, TDR-011): New Drill starts the first and queues the rest.
-- On the server so a closed tab or another device does not lose them. Deleting the account deletes the rows.
CREATE TABLE drill_queue (
    owner_id    UUID          NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    seq         SMALLINT      NOT NULL,
    technology  VARCHAR(40)   NOT NULL,
    PRIMARY KEY (owner_id, seq)
);
