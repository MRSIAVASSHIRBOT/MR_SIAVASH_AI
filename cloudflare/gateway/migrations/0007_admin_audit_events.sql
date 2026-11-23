CREATE TABLE admin_audit_events (
 id TEXT PRIMARY KEY NOT NULL CHECK(length(id) = 36),
 actor_email TEXT NOT NULL CHECK(length(actor_email) BETWEEN 3 AND 254),
 action TEXT NOT NULL CHECK(length(action) BETWEEN 1 AND 80),
 target_type TEXT NOT NULL CHECK(length(target_type) BETWEEN 1 AND 80),
 target_id TEXT CHECK(target_id IS NULL OR length(target_id) <= 128),
 request_id TEXT NOT NULL CHECK(length(request_id) = 36),
 metadata_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata_json)),
 created_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_admin_audit_events_created
 ON admin_audit_events(created_at DESC, id DESC);

CREATE TRIGGER admin_audit_events_no_update
 BEFORE UPDATE ON admin_audit_events
 BEGIN
  SELECT RAISE(ABORT, 'admin_audit_events is append-only');
 END;

CREATE TRIGGER admin_audit_events_no_delete
 BEFORE DELETE ON admin_audit_events
 BEGIN
  SELECT RAISE(ABORT, 'admin_audit_events is append-only');
 END;
