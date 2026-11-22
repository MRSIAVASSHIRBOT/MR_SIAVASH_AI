-- Deduplicate retried customer replies without retaining reply text or bearer tokens.
CREATE TABLE support_message_idempotency (
    ticket_id TEXT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    idempotency_key TEXT NOT NULL CHECK(length(idempotency_key) = 36),
    request_fingerprint TEXT NOT NULL CHECK(
        length(request_fingerprint) = 64 AND
        request_fingerprint NOT GLOB '*[^0-9a-f]*'
    ),
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL CHECK(expires_at > created_at),
    PRIMARY KEY(ticket_id, idempotency_key)
) STRICT;

CREATE INDEX idx_support_message_idempotency_expiry
    ON support_message_idempotency(expires_at);
