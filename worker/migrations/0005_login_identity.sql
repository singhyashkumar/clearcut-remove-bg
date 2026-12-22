-- 0005: add verified Google identity details to login-session records.
-- Values are extracted from a Firebase ID token only after its signature and
-- standard claims have been validated. Existing rows remain valid with NULL
-- identity fields and can be enriched on the next observation of that session.
ALTER TABLE login_sessions ADD COLUMN email TEXT;
ALTER TABLE login_sessions ADD COLUMN display_name TEXT;
