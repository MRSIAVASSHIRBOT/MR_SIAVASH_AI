-- D1 migration 0011: server-side opaque consumer sessions.
-- This schema is not an authentication implementation. Rows may only be created
-- after a trusted adapter has cryptographically verified an external identity.
-- Store SHA-256 hashes, never raw browser session or CSRF tokens.

CREATE TABLE consumer_sessions (
  session_hash TEXT PRIMARY KEY NOT NULL CHECK (
    length(session_hash) = 64 AND session_hash NOT GLOB '*[^0-9a-f]*'
  ),
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token_hash TEXT NOT NULL CHECK (
    length(csrf_token_hash) = 64 AND csrf_token_hash NOT GLOB '*[^0-9a-f]*'
  ),
  created_at TEXT NOT NULL CHECK (
    created_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
  ),
  last_seen_at TEXT NOT NULL CHECK (
    last_seen_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
  ),
  idle_expires_at TEXT NOT NULL CHECK (
    idle_expires_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
  ),
  absolute_expires_at TEXT NOT NULL CHECK (
    absolute_expires_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
  ),
  revoked_at TEXT CHECK (
    revoked_at IS NULL OR revoked_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9].[0-9][0-9][0-9]Z'
  ),
  CHECK (last_seen_at >= created_at),
  CHECK (idle_expires_at > last_seen_at),
  CHECK (absolute_expires_at >= idle_expires_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
) STRICT;

CREATE INDEX idx_consumer_sessions_user_active
  ON consumer_sessions (user_id, revoked_at, absolute_expires_at);

CREATE INDEX idx_consumer_sessions_expiry
  ON consumer_sessions (idle_expires_at, absolute_expires_at);
