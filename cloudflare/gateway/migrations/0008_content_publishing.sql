-- D1 migration 0008: reviewed, revisioned public content and metadata-only admin audit.
-- Draft and review content is never visible through the public API.
CREATE TABLE content_entries (
    id TEXT PRIMARY KEY NOT NULL CHECK (
        length(id) = 36
        AND substr(id, 9, 1) = '-'
        AND substr(id, 14, 1) = '-'
        AND substr(id, 19, 1) = '-'
        AND substr(id, 24, 1) = '-'
        AND length(replace(id, '-', '')) = 32
        AND id NOT GLOB '*[^0-9a-f-]*'
    ),
    slug TEXT NOT NULL UNIQUE CHECK (
        length(slug) BETWEEN 3 AND 100
        AND slug NOT GLOB '*[^a-z0-9-]*'
        AND substr(slug, 1, 1) <> '-'
        AND substr(slug, -1, 1) <> '-'
        AND instr(slug, '--') = 0
    ),
    content_type TEXT NOT NULL CHECK (
        content_type IN ('article', 'lesson', 'research-note', 'project-showcase', 'tool-guide')
    ),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (
        status IN ('draft', 'review', 'approved', 'published', 'archived')
    ),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
    summary TEXT NOT NULL DEFAULT '' CHECK (length(summary) <= 600),
    body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 9000),
    locale TEXT NOT NULL DEFAULT 'fa' CHECK (locale IN ('fa', 'en')),
    category TEXT NOT NULL CHECK (
        length(category) BETWEEN 2 AND 40
        AND category NOT GLOB '*[^a-z0-9-]*'
        AND substr(category, 1, 1) <> '-'
        AND substr(category, -1, 1) <> '-'
    ),
    tags_json TEXT NOT NULL DEFAULT '[]' CHECK (
        length(tags_json) <= 2048
        AND json_valid(tags_json)
        AND json_type(tags_json) = 'array'
    ),
    search_text TEXT NOT NULL CHECK (length(search_text) BETWEEN 1 AND 50000),
    canonical_url TEXT CHECK (canonical_url IS NULL OR length(canonical_url) <= 2048),
    created_by TEXT NOT NULL CHECK (length(created_by) BETWEEN 3 AND 254),
    updated_by TEXT NOT NULL CHECK (length(updated_by) BETWEEN 3 AND 254),
    created_at TEXT NOT NULL CHECK (length(created_at) = 24),
    updated_at TEXT NOT NULL CHECK (length(updated_at) = 24 AND updated_at >= created_at),
    published_at TEXT,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    CHECK (status <> 'published' OR published_at IS NOT NULL)
) STRICT;

CREATE INDEX idx_content_entries_publication
    ON content_entries(status, published_at DESC, id DESC);

CREATE INDEX idx_content_entries_category
    ON content_entries(status, category, published_at DESC, id DESC);

CREATE INDEX idx_content_entries_type
    ON content_entries(status, content_type, published_at DESC, id DESC);

CREATE TABLE content_revisions (
    revision_id TEXT PRIMARY KEY NOT NULL CHECK (length(revision_id) = 36),
    entry_id TEXT NOT NULL REFERENCES content_entries(id) ON DELETE CASCADE,
    revision_no INTEGER NOT NULL CHECK (revision_no >= 1),
    action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'status_changed')),
    content_type TEXT NOT NULL CHECK (
        content_type IN ('article', 'lesson', 'research-note', 'project-showcase', 'tool-guide')
    ),
    status TEXT NOT NULL CHECK (
        status IN ('draft', 'review', 'approved', 'published', 'archived')
    ),
    slug TEXT NOT NULL CHECK (length(slug) BETWEEN 3 AND 100),
    title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 160),
    summary TEXT NOT NULL CHECK (length(summary) <= 600),
    body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 9000),
    locale TEXT NOT NULL CHECK (locale IN ('fa', 'en')),
    category TEXT NOT NULL CHECK (length(category) BETWEEN 2 AND 40),
    tags_json TEXT NOT NULL CHECK (length(tags_json) <= 2048 AND json_valid(tags_json) AND json_type(tags_json) = 'array'),
    canonical_url TEXT CHECK (canonical_url IS NULL OR length(canonical_url) <= 2048),
    published_at TEXT,
    actor_email TEXT NOT NULL CHECK (length(actor_email) BETWEEN 3 AND 254),
    request_id TEXT NOT NULL CHECK (length(request_id) = 36),
    created_at TEXT NOT NULL CHECK (length(created_at) = 24),
    UNIQUE(entry_id, revision_no)
) STRICT;

CREATE INDEX idx_content_revisions_entry
    ON content_revisions(entry_id, revision_no DESC);

CREATE TRIGGER content_revisions_no_update
BEFORE UPDATE ON content_revisions
BEGIN
    SELECT RAISE(ABORT, 'content revisions are append-only');
END;

CREATE TRIGGER content_revisions_no_delete
BEFORE DELETE ON content_revisions
BEGIN
    SELECT RAISE(ABORT, 'content revisions are append-only');
END;

CREATE TABLE admin_content_audit_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL UNIQUE CHECK (length(event_id) = 36),
    actor_email TEXT NOT NULL CHECK (length(actor_email) BETWEEN 3 AND 254),
    action TEXT NOT NULL CHECK (
        action IN ('content.created', 'content.updated', 'content.status_changed', 'content.published')
    ),
    target_type TEXT NOT NULL CHECK (target_type = 'content_entry'),
    target_id TEXT NOT NULL CHECK (length(target_id) = 36),
    from_status TEXT CHECK (from_status IS NULL OR from_status IN ('draft', 'review', 'approved', 'published', 'archived')),
    to_status TEXT NOT NULL CHECK (to_status IN ('draft', 'review', 'approved', 'published', 'archived')),
    revision_no INTEGER NOT NULL CHECK (revision_no >= 1),
    request_id TEXT NOT NULL CHECK (length(request_id) = 36),
    summary TEXT NOT NULL CHECK (length(summary) BETWEEN 1 AND 160),
    created_at TEXT NOT NULL CHECK (length(created_at) = 24)
) STRICT;

CREATE INDEX idx_admin_content_audit_events_created
    ON admin_content_audit_events(created_at DESC, id DESC);

CREATE INDEX idx_admin_content_audit_events_target
    ON admin_content_audit_events(target_id, created_at DESC, id DESC);

CREATE TRIGGER admin_content_audit_events_no_update
BEFORE UPDATE ON admin_content_audit_events
BEGIN
    SELECT RAISE(ABORT, 'admin content audit events are append-only');
END;

CREATE TRIGGER admin_content_audit_events_no_delete
BEFORE DELETE ON admin_content_audit_events
BEGIN
    SELECT RAISE(ABORT, 'admin content audit events are append-only');
END;
