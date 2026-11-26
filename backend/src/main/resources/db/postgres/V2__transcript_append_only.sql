-- PostgreSQL only: the transcript is an immutable ledger. Rows can be inserted, never changed.
-- DELETE stays allowed, so a user's data can be removed (account deletion, ADR-002).
CREATE FUNCTION transcript_entry_no_update() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'transcript_entry is append-only: rows cannot be updated';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transcript_entry_append_only
    BEFORE UPDATE ON transcript_entry
    FOR EACH ROW EXECUTE FUNCTION transcript_entry_no_update();
