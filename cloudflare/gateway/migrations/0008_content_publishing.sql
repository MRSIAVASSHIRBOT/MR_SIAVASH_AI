-- Server-backed editorial publishing with immutable revision and audit histories.
CREATE TABLE content_entries (
    id TEXT PRIMARY KEY CHECK(length(id) = 36),
    slug TEXT NOT NULL UNIQUE CHECK(
        length(slug) BETWEEN 3 AND 80 AND
        slug NOT GLOB '*[^a-z0-9-]*' AND
        substr(slug, 1, 1) <> '-' AND
        substr(slug, -1, 1) <> '-'
    ),
    content_type TEXT NOT NULL CHECK(
        content_type IN ('lesson', 'article', 'research-note', 'project-showcase', 'tool-guide')
    ),
    status TEXT NOT NULL CHECK(
        status IN ('draft', 'review', 'approved', 'published', 'archived')
    ),
    title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
    summary TEXT NOT NULL CHECK(length(summary) BETWEEN 1 AND 1000),
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 12000),
    tags_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(tags_json)),
    references_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(references_json)),
    version INTEGER NOT NULL DEFAULT 1 CHECK(version >= 1),
    created_by TEXT NOT NULL CHECK(length(created_by) BETWEEN 3 AND 254),
    updated_by TEXT NOT NULL CHECK(length(updated_by) BETWEEN 3 AND 254),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    published_at TEXT,
    CHECK(status <> 'published' OR published_at IS NOT NULL)
) STRICT;

CREATE INDEX idx_content_entries_publication
    ON content_entries(status, published_at DESC, id DESC);
CREATE INDEX idx_content_entries_admin
    ON content_entries(status, updated_at DESC, id DESC);

CREATE TABLE content_revisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content_id TEXT NOT NULL REFERENCES content_entries(id) ON DELETE RESTRICT,
    revision INTEGER NOT NULL CHECK(revision >= 1),
    content_type TEXT NOT NULL CHECK(
        content_type IN ('lesson', 'article', 'research-note', 'project-showcase', 'tool-guide')
    ),
    status TEXT NOT NULL CHECK(
        status IN ('draft', 'review', 'approved', 'published', 'archived')
    ),
    title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
    summary TEXT NOT NULL CHECK(length(summary) BETWEEN 1 AND 1000),
    body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 12000),
    tags_json TEXT NOT NULL CHECK(json_valid(tags_json)),
    references_json TEXT NOT NULL CHECK(json_valid(references_json)),
    editor_email TEXT NOT NULL CHECK(length(editor_email) BETWEEN 3 AND 254),
    action TEXT NOT NULL CHECK(action IN ('created', 'updated', 'status_changed')),
    created_at TEXT NOT NULL,
    UNIQUE(content_id, revision)
) STRICT;

CREATE INDEX idx_content_revisions_content
    ON content_revisions(content_id, revision DESC);

CREATE TRIGGER content_revisions_no_update
BEFORE UPDATE ON content_revisions
BEGIN
    SELECT RAISE(ABORT, 'content revisions are immutable');
END;

CREATE TRIGGER content_revisions_no_delete
BEFORE DELETE ON content_revisions
BEGIN
    SELECT RAISE(ABORT, 'content revisions are immutable');
END;

CREATE TABLE admin_content_audit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL UNIQUE CHECK(length(event_id) = 36),
    actor_email TEXT NOT NULL CHECK(length(actor_email) BETWEEN 3 AND 254),
    action TEXT NOT NULL CHECK(
        action IN ('content.created', 'content.updated', 'content.status_changed')
    ),
    content_id TEXT NOT NULL REFERENCES content_entries(id) ON DELETE RESTRICT,
    request_id TEXT NOT NULL CHECK(length(request_id) = 36),
    summary TEXT NOT NULL CHECK(length(summary) BETWEEN 1 AND 160),
    created_at TEXT NOT NULL
) STRICT;

CREATE INDEX idx_admin_content_audit_created
    ON admin_content_audit_events(created_at DESC, id DESC);

CREATE TRIGGER admin_content_audit_no_update
BEFORE UPDATE ON admin_content_audit_events
BEGIN
    SELECT RAISE(ABORT, 'content audit events are append-only');
END;

CREATE TRIGGER admin_content_audit_no_delete
BEFORE DELETE ON admin_content_audit_events
BEGIN
    SELECT RAISE(ABORT, 'content audit events are append-only');
END;
