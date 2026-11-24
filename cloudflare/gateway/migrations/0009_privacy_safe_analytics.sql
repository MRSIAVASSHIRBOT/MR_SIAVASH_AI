-- D1 migration 0009: consent-gated, identifier-free daily analytics aggregates.
-- No user, device, session, IP, referrer, user-agent, free-text, or event ID is stored.

CREATE TABLE privacy_safe_analytics_daily (
  event_date TEXT NOT NULL CHECK (
    length(event_date) = 10
    AND event_date GLOB '????-??-??'
    AND event_date NOT GLOB '*[^0-9-]*'
    AND substr(event_date, 5, 1) = '-'
    AND substr(event_date, 8, 1) = '-'
  ),
  event_type TEXT NOT NULL CHECK (
    event_type IN ('page_view', 'tool_open', 'content_open', 'assistant_open', 'support_open')
  ),
  route_key TEXT NOT NULL CHECK (
    route_key IN ('home', 'identity', 'learn', 'projects', 'knowledge', 'research', 'academy', 'python', 'tools', 'json_workbench', 'content', 'studio', 'subtitle_studio', 'contact', 'privacy')
  ),
  event_count INTEGER NOT NULL DEFAULT 0 CHECK (
    event_count BETWEEN 1 AND 10000000
  ),
  updated_at TEXT NOT NULL CHECK (length(updated_at) = 24),
  PRIMARY KEY (event_date, event_type, route_key)
) STRICT;

CREATE INDEX idx_privacy_safe_analytics_date
  ON privacy_safe_analytics_daily(event_date DESC, event_type, route_key);

CREATE TRIGGER privacy_safe_analytics_no_update_identity
BEFORE UPDATE ON privacy_safe_analytics_daily
WHEN NEW.event_date <> OLD.event_date
  OR NEW.event_type <> OLD.event_type
  OR NEW.route_key <> OLD.route_key
BEGIN
  SELECT RAISE(ABORT, 'analytics aggregate dimensions are immutable');
END;
