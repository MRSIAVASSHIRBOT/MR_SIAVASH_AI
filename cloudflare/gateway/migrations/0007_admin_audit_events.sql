-- Append-only audit metadata for verified administrator actions.
-- Ticket message bodies, secrets, access tokens, and other private payloads are never stored here.
CREATE TABLE admin_audit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL UNIQUE CHECK (length(event_id) = 36),
    actor_email TEXT NOT NULL CHECK (length(actor_email) BETWEEN 3 AND 254),
    action TEXT NOT NULL CHECK (
        action IN ('support.ticket.reply', 'support.ticket.status_changed')
    ),
    target_type TEXT NOT NULL CHECK (target_type = 'support_ticket'),
    target_id TEXT NOT NULL CHECK (length(target_id) = 36),
    request_id TEXT NOT NULL CHECK (length(request_id) = 36),
    outcome TEXT NOT NULL CHECK (outcome = 'success'),
    summary TEXT NOT NULL CHECK (length(summary) BETWEEN 1 AND 160),
    created_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_admin_audit_events_created
    ON admin_audit_events(created_at DESC, id DESC);

-- Application code may append events but cannot amend or erase audit history.
CREATE TRIGGER admin_audit_events_no_update
BEFORE UPDATE ON admin_audit_events
BEGIN
    SELECT RAISE(ABORT, 'admin audit events are append-only');
END;

CREATE TRIGGER admin_audit_events_no_delete
BEFORE DELETE ON admin_audit_events
BEGIN
    SELECT RAISE(ABORT, 'admin audit events are append-only');
END;
