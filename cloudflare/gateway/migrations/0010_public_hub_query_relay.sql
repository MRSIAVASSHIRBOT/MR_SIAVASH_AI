-- Owner-paired, public-query-only relay between the public Gateway and a
-- Hub-initiated outbound connector. No owner/private Hub records belong here.

CREATE TABLE hub_connector_challenges (
    challenge_id TEXT PRIMARY KEY NOT NULL CHECK(length(challenge_id) = 36),
    challenge_hash TEXT NOT NULL UNIQUE CHECK(length(challenge_hash) = 64 AND challenge_hash NOT GLOB '*[^0-9a-f]*'),
    connector_id TEXT NOT NULL CHECK(length(connector_id) = 36),
    environment TEXT NOT NULL CHECK(environment IN ('preview', 'production')),
    site_origin TEXT NOT NULL CHECK(length(site_origin) BETWEEN 9 AND 255),
    requested_scopes_json TEXT NOT NULL CHECK(requested_scopes_json = '["public_assistant:process"]'),
    created_by TEXT NOT NULL CHECK(length(created_by) BETWEEN 3 AND 254),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL CHECK(expires_at > created_at),
    used_at INTEGER
) STRICT;
CREATE INDEX idx_hub_connector_challenges_expiry ON hub_connector_challenges(expires_at);

CREATE TABLE hub_connectors (
    connector_id TEXT PRIMARY KEY NOT NULL CHECK(length(connector_id) = 36),
    challenge_id TEXT UNIQUE REFERENCES hub_connector_challenges(challenge_id) ON DELETE SET NULL CHECK(challenge_id IS NULL OR length(challenge_id) = 36),
    environment TEXT NOT NULL CHECK(environment IN ('preview', 'production')),
    site_origin TEXT NOT NULL CHECK(length(site_origin) BETWEEN 9 AND 255),
    public_key TEXT NOT NULL CHECK(length(public_key) = 43),
    scopes_json TEXT NOT NULL CHECK(scopes_json = '["public_assistant:process"]'),
    protocol_version TEXT NOT NULL CHECK(length(protocol_version) BETWEEN 1 AND 32),
    connector_version TEXT NOT NULL CHECK(length(connector_version) BETWEEN 1 AND 64),
    health_state TEXT NOT NULL CHECK(health_state IN ('healthy', 'degraded', 'offline')),
    status TEXT NOT NULL CHECK(status IN ('active', 'revoked')),
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    revoked_at INTEGER
) STRICT;
CREATE INDEX idx_hub_connectors_environment_status ON hub_connectors(environment, status, last_seen_at DESC);

CREATE TABLE hub_connector_nonces (
    connector_id TEXT NOT NULL REFERENCES hub_connectors(connector_id) ON DELETE CASCADE,
    nonce_hash TEXT NOT NULL CHECK(length(nonce_hash) = 64 AND nonce_hash NOT GLOB '*[^0-9a-f]*'),
    used_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL CHECK(expires_at > used_at),
    PRIMARY KEY(connector_id, nonce_hash)
) STRICT;
CREATE INDEX idx_hub_connector_nonces_expiry ON hub_connector_nonces(expires_at);

CREATE TABLE hub_assistant_relay_requests (
    request_id TEXT PRIMARY KEY NOT NULL CHECK(length(request_id) = 36),
    connector_id TEXT NOT NULL REFERENCES hub_connectors(connector_id),
    environment TEXT NOT NULL CHECK(environment IN ('preview', 'production')),
    site_origin TEXT NOT NULL CHECK(length(site_origin) BETWEEN 9 AND 255),
    message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 2000),
    public_context_json TEXT NOT NULL CHECK(length(public_context_json) <= 8192),
    poll_credential_hash TEXT CHECK(poll_credential_hash IS NULL OR (length(poll_credential_hash) = 64 AND poll_credential_hash NOT GLOB '*[^0-9a-f]*')),
    poll_credential_expires_at INTEGER NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending', 'leased', 'completed', 'expired', 'failed')),
    request_expires_at INTEGER NOT NULL,
    lease_batch_id TEXT,
    lease_token_hash TEXT CHECK(lease_token_hash IS NULL OR (length(lease_token_hash) = 64 AND lease_token_hash NOT GLOB '*[^0-9a-f]*')),
    lease_until INTEGER,
    attempt_count INTEGER NOT NULL DEFAULT 0 CHECK(attempt_count BETWEEN 0 AND 3),
    response_text TEXT CHECK(response_text IS NULL OR length(response_text) <= 8000),
    response_sources_json TEXT CHECK(response_sources_json IS NULL OR length(response_sources_json) <= 8192),
    completion_digest TEXT CHECK(completion_digest IS NULL OR (length(completion_digest) = 64 AND completion_digest NOT GLOB '*[^0-9a-f]*')),
    created_at INTEGER NOT NULL,
    completed_at INTEGER,
    purge_after INTEGER NOT NULL CHECK(purge_after > created_at)
) STRICT;
CREATE INDEX idx_hub_assistant_relay_queue ON hub_assistant_relay_requests(connector_id, status, created_at, request_id);
CREATE INDEX idx_hub_assistant_relay_purge ON hub_assistant_relay_requests(purge_after);

CREATE TABLE hub_connector_pull_batches (
    batch_id TEXT PRIMARY KEY NOT NULL CHECK(length(batch_id) = 36),
    connector_id TEXT NOT NULL REFERENCES hub_connectors(connector_id) ON DELETE CASCADE,
    input_cursor_hash TEXT NOT NULL CHECK(length(input_cursor_hash) = 64 AND input_cursor_hash NOT GLOB '*[^0-9a-f]*'),
    output_cursor TEXT NOT NULL CHECK(length(output_cursor) <= 1024),
    items_json TEXT NOT NULL CHECK(length(items_json) <= 16384),
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL CHECK(expires_at > created_at),
    UNIQUE(connector_id, input_cursor_hash)
) STRICT;
CREATE INDEX idx_hub_connector_pull_batches_expiry ON hub_connector_pull_batches(expires_at);

-- Metadata-only audit trail for pairing and consequential connector events.
-- It intentionally has no columns for message text, responses, tokens or signatures.
CREATE TABLE hub_connector_audit_events (
    event_id TEXT PRIMARY KEY NOT NULL CHECK(length(event_id) = 36),
    event_type TEXT NOT NULL CHECK(event_type IN (
        'hub_connector.challenge_created',
        'hub_connector.paired',
        'hub_connector.revoked',
        'hub_connector.heartbeat',
        'hub_connector.request_completed'
    )),
    connector_id TEXT NOT NULL CHECK(length(connector_id) = 36),
    environment TEXT NOT NULL CHECK(environment IN ('preview', 'production')),
    request_id TEXT NOT NULL CHECK(length(request_id) = 36),
    route_template TEXT NOT NULL CHECK(length(route_template) BETWEEN 1 AND 120),
    outcome TEXT NOT NULL CHECK(outcome IN ('accepted', 'rejected', 'revoked')),
    status_code INTEGER NOT NULL CHECK(status_code BETWEEN 100 AND 599),
    elapsed_ms INTEGER NOT NULL CHECK(elapsed_ms BETWEEN 0 AND 120000),
    created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX idx_hub_connector_audit_connector ON hub_connector_audit_events(connector_id, created_at DESC);
CREATE INDEX idx_hub_connector_audit_created ON hub_connector_audit_events(created_at DESC);
CREATE TRIGGER hub_connector_audit_no_update
BEFORE UPDATE ON hub_connector_audit_events
BEGIN
    SELECT RAISE(ABORT, 'hub connector audit events are append-only');
END;
CREATE TRIGGER hub_connector_audit_no_delete
BEFORE DELETE ON hub_connector_audit_events
BEGIN
    SELECT RAISE(ABORT, 'hub connector audit events are append-only');
END;
