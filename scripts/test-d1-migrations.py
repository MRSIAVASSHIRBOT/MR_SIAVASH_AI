#!/usr/bin/env python3
"""Run D1 migration contract tests against an isolated in-memory SQLite database."""

from pathlib import Path
import re
import sqlite3
import sys

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "cloudflare" / "gateway" / "migrations"
NAME_PATTERN = re.compile(r"^(\d{4,})_[a-z0-9_]+\.sql$")


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def expect_integrity_error(connection, statement, parameters, label):
    try:
        connection.execute(statement, parameters)
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f"database did not reject invalid {label}")


def main():
    files = sorted(MIGRATIONS.glob("*.sql"))
    require(files, "no D1 migration files found")

    versions = []
    for path in files:
        match = NAME_PATTERN.fullmatch(path.name)
        require(match is not None, f"invalid migration filename: {path.name}")
        versions.append(int(match.group(1)))
    require(len(versions) == len(set(versions)), "duplicate migration version")
    require(versions == list(range(1, len(versions) + 1)), "migration versions must be contiguous")
    require(versions == sorted(versions), "migrations are not in version order")

    now = "2026-11-06T10:00:00.000Z"
    later = "2026-11-07T10:00:00.000Z"
    owner_a = "11111111-1111-4111-8111-111111111111"
    owner_b = "22222222-2222-4222-8222-222222222222"
    owner_legacy = "66666666-6666-4666-8666-666666666666"
    task_a = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
    task_b = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    task_legacy = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
    insert_task = (
        "INSERT INTO workspace_tasks "
        "(id, owner_id, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
    )
    insert_idempotency = (
        "INSERT INTO workspace_idempotency VALUES (?, ?, ?, ?, ?, ?, ?)"
    )

    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for path in files:
        db.executescript(path.read_text(encoding="utf-8"))
        # Seed pre-identity records after migration 0001 to prove migration 0002
        # backfills principals and preserves tenant data while adding foreign keys.
        if path.name == "0001_workspace_tasks.sql":
            db.execute(insert_task, (
                task_legacy, owner_legacy, "Legacy task", now, later
            ))
            db.execute(insert_idempotency, (
                owner_legacy, "legacy-request-001", "a" * 64, 201,
                '{"legacy":true}', now, later
            ))

    tables = {
        row[0]
        for row in db.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        )
    }
    require({
        "users", "auth_identities", "workspace_tasks", "workspace_idempotency", "support_tickets", "support_messages", "api_rate_limits", "support_retention_runs", "support_ticket_status_events", "support_message_idempotency", "admin_audit_events", "content_entries", "content_revisions", "admin_content_audit_events", "privacy_safe_analytics_daily", "hub_connector_challenges", "hub_connectors", "hub_connector_nonces", "hub_assistant_relay_requests", "hub_connector_pull_batches", "hub_connector_audit_events", "consumer_sessions"
    } <= tables, "identity, workspace and support tables were not created")

    indexes = {
        row[0]
        for row in db.execute(
            "SELECT name FROM sqlite_master WHERE type = 'index' AND name IS NOT NULL"
        )
    }
    for index in (
        "idx_auth_identities_user",
        "idx_workspace_tasks_owner_updated",
        "idx_workspace_idempotency_expiry",
        "idx_support_tickets_status_updated",
        "idx_support_messages_ticket_created",
        "idx_api_rate_limits_expiry",
        "idx_support_retention_runs_completed",
        "idx_support_ticket_status_events_ticket_created",
        "idx_support_message_idempotency_expiry",
        "idx_admin_audit_events_created",
        "idx_content_entries_publication",
        "idx_content_entries_category",
        "idx_content_entries_type",
        "idx_content_revisions_entry",
        "idx_admin_content_audit_events_created",
        "idx_admin_content_audit_events_target",
        "idx_privacy_safe_analytics_date",
        "idx_hub_connector_challenges_expiry",
        "idx_hub_connectors_environment_status",
        "idx_hub_connector_nonces_expiry",
        "idx_hub_assistant_relay_queue",
        "idx_hub_assistant_relay_purge",
        "idx_hub_connector_pull_batches_expiry",
        "idx_hub_connector_audit_connector",
        "idx_hub_connector_audit_created",
        "idx_consumer_sessions_user_active",
        "idx_consumer_sessions_expiry",
    ):
        require(index in indexes, f"required index is missing: {index}")

    expect_integrity_error(
        db,
        """INSERT INTO support_retention_runs (
            id, scheduled_time, completed_at, retention_days,
            deleted_support_tickets, deleted_idempotency_records,
            deleted_rate_limit_buckets
        ) VALUES (?, ?, ?, ?, ?, ?, ?)""",
        ("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", now, now, 7, 0, 0, 0),
        "unsafe support retention period",
    )
    expect_integrity_error(
        db,
        """INSERT INTO support_retention_runs (
            id, scheduled_time, completed_at, retention_days,
            deleted_support_tickets, deleted_idempotency_records,
            deleted_rate_limit_buckets
        ) VALUES (?, ?, ?, ?, ?, ?, ?)""",
        ("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", now, now, 90, -1, 0, 0),
        "negative support cleanup count",
    )

    audit_event = (
        "aaaaaaaa-0000-4000-8000-000000000001",
        "admin@example.test",
        "support.ticket.status_changed",
        "support_ticket",
        "bbbbbbbb-0000-4000-8000-000000000001",
        "cccccccc-0000-4000-8000-000000000001",
        "success",
        "Administrator changed a support ticket status.",
        now,
    )
    db.execute(
        """INSERT INTO admin_audit_events
        (event_id, actor_email, action, target_type, target_id, request_id,
         outcome, summary, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        audit_event,
    )
    expect_integrity_error(
        db,
        "UPDATE admin_audit_events SET summary = ? WHERE event_id = ?",
        ("tampered", audit_event[0]),
        "mutation of append-only administrator audit history",
    )
    expect_integrity_error(
        db,
        "DELETE FROM admin_audit_events WHERE event_id = ?",
        (audit_event[0],),
        "deletion of append-only administrator audit history",
    )
    require(
        db.execute(
            "SELECT actor_email, action, summary FROM admin_audit_events WHERE event_id = ?",
            (audit_event[0],),
        ).fetchone() == (
            "admin@example.test",
            "support.ticket.status_changed",
            "Administrator changed a support ticket status.",
        ),
        "administrator audit event was not preserved",
    )

    content_id = "aaaaaaaa-0000-4000-8000-000000000002"
    content_revision_id = "bbbbbbbb-0000-4000-8000-000000000002"
    content_request_id = "cccccccc-0000-4000-8000-000000000002"
    content_audit_id = "dddddddd-0000-4000-8000-000000000002"
    content_entry = (
        content_id, "python-basics", "article", "draft",
        "آموزش مقدماتی پایتون", "مبانی برنامه‌نویسی",
        "متن آموزشی نمونه", "fa", "education", '["پایتون"]',
        "آموزش مقدماتی پایتون مبانی برنامه نویسی پایتون",
        None, "admin@example.test", "admin@example.test", now, now, None, 1,
    )
    content_insert = """INSERT INTO content_entries
        (id, slug, content_type, status, title, summary, body, locale,
         category, tags_json, search_text, canonical_url, created_by,
         updated_by, created_at, updated_at, published_at, version)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"""
    db.execute(content_insert, content_entry)
    require(
        db.execute(
            "SELECT slug, status, version FROM content_entries WHERE id = ?",
            (content_id,),
        ).fetchone() == ("python-basics", "draft", 1),
        "content draft was not inserted with its initial state",
    )
    expect_integrity_error(
        db,
        "UPDATE content_entries SET status = 'published' WHERE id = ?",
        (content_id,),
        "publishing content without a published_at timestamp",
    )
    expect_integrity_error(
        db,
        content_insert,
        (*content_entry[:3], "published", *content_entry[4:]),
        "published content without a publication timestamp",
    )
    expect_integrity_error(
        db,
        content_insert,
        (content_id, *content_entry[1:]),
        "duplicate content entry ID and slug",
    )

    revision = (
        content_revision_id, content_id, 1, "created", "article", "draft",
        "python-basics", "آموزش مقدماتی پایتون", "مبانی برنامه‌نویسی",
        "متن آموزشی نمونه", "fa", "education", '["پایتون"]', None, None,
        "admin@example.test", content_request_id, now,
    )
    db.execute(
        """INSERT INTO content_revisions
        (revision_id, entry_id, revision_no, action, content_type, status,
         slug, title, summary, body, locale, category, tags_json, canonical_url,
         published_at, actor_email, request_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        revision,
    )
    expect_integrity_error(
        db,
        "UPDATE content_revisions SET title = ? WHERE revision_id = ?",
        ("tampered", content_revision_id),
        "mutation of immutable content revision",
    )
    expect_integrity_error(
        db,
        "DELETE FROM content_revisions WHERE revision_id = ?",
        (content_revision_id,),
        "deletion of immutable content revision",
    )
    expect_integrity_error(
        db,
        """INSERT INTO content_revisions
        (revision_id, entry_id, revision_no, action, content_type, status,
         slug, title, summary, body, locale, category, tags_json, canonical_url,
         published_at, actor_email, request_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        ("eeeeeeee-0000-4000-8000-000000000002", content_id, 1, "updated",
         "article", "draft", "python-basics", "Duplicate revision",
         "Summary", "Body", "fa", "education", "[]", None, None,
         "admin@example.test", content_request_id, now),
        "duplicate content revision number",
    )

    content_audit = (
        content_audit_id, "admin@example.test", "content.created",
        "content_entry", content_id, None, "draft", 1, content_request_id,
        "پیش‌نویس محتوای جدید ساخته شد.", now,
    )
    db.execute(
        """INSERT INTO admin_content_audit_events
        (event_id, actor_email, action, target_type, target_id, from_status,
         to_status, revision_no, request_id, summary, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        content_audit,
    )
    expect_integrity_error(
        db,
        "UPDATE admin_content_audit_events SET summary = ? WHERE event_id = ?",
        ("tampered", content_audit_id),
        "mutation of append-only content audit",
    )
    expect_integrity_error(
        db,
        "DELETE FROM admin_content_audit_events WHERE event_id = ?",
        (content_audit_id,),
        "deletion of append-only content audit",
    )
    require(
        db.execute(
            "SELECT action, target_type, to_status FROM admin_content_audit_events WHERE event_id = ?",
            (content_audit_id,),
        ).fetchone() == ("content.created", "content_entry", "draft"),
        "content audit event was not preserved",
    )
    require(
        db.execute(
            "SELECT action, status, actor_email FROM content_revisions WHERE revision_id = ?",
            (content_revision_id,),
        ).fetchone() == ("created", "draft", "admin@example.test"),
        "content revision snapshot was not preserved",
    )

    legacy_user = db.execute(
        "SELECT status, created_at, updated_at FROM users WHERE id = ?",
        (owner_legacy,),
    ).fetchone()
    require(legacy_user == ("active", now, later),
            "existing workspace owner was not backfilled correctly")
    require(
        db.execute(
            "SELECT text FROM workspace_tasks WHERE id = ?", (task_legacy,)
        ).fetchone() == ("Legacy task",),
        "task data was not preserved by the identity migration",
    )
    require(
        db.execute(
            "SELECT response_body FROM workspace_idempotency "
            "WHERE owner_id = ? AND idempotency_key = ?",
            (owner_legacy, "legacy-request-001"),
        ).fetchone() == ('{"legacy":true}',),
        "idempotency data was not preserved by the identity migration",
    )

    for owner in (owner_a, owner_b):
        db.execute(
            "INSERT INTO users (id, created_at, updated_at) VALUES (?, ?, ?)",
            (owner, now, now),
        )

    identity_a = "33333333-3333-4333-8333-333333333333"
    identity_b = "44444444-4444-4444-8444-444444444444"
    identity_c = "55555555-5555-4555-8555-555555555555"
    db.execute(
        "INSERT INTO auth_identities VALUES (?, ?, ?, ?, ?)",
        (identity_a, owner_a, "https://issuer.example", "subject-1", now),
    )
    expect_integrity_error(
        db,
        "INSERT INTO auth_identities VALUES (?, ?, ?, ?, ?)",
        (identity_b, owner_b, "https://issuer.example", "subject-1", now),
        "duplicate issuer/subject identity",
    )
    db.execute(
        "INSERT INTO auth_identities VALUES (?, ?, ?, ?, ?)",
        (identity_c, owner_b, "https://another-issuer.example", "subject-1", now),
    )

    db.execute(insert_task, (task_a, owner_a, "Owner A task", now, now))
    db.execute(insert_task, (task_b, owner_b, "Owner B task", now, now))

    visible_to_a = db.execute(
        "SELECT id, text FROM workspace_tasks WHERE owner_id = ? "
        "ORDER BY updated_at DESC, id DESC",
        (owner_a,),
    ).fetchall()
    require(visible_to_a == [(task_a, "Owner A task")],
            "owner-scoped query returned another owner's task")

    expect_integrity_error(
        db, insert_task,
        ("not-a-valid-uuid-0000000000000000", owner_a, "Invalid ID", now, now),
        "malformed task UUID",
    )
    expect_integrity_error(
        db, insert_task,
        ("dddddddd-dddd-4ddd-8ddd-dddddddddddd", owner_a, "   ", now, now),
        "whitespace-only task text",
    )
    expect_integrity_error(
        db, insert_task,
        ("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", owner_a, "x" * 121, now, now),
        "overlong task text",
    )
    expect_integrity_error(
        db,
        "INSERT INTO workspace_tasks "
        "(id, owner_id, text, done, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        ("ffffffff-ffff-4fff-8fff-ffffffffffff", owner_a, "Invalid state", 2, now, now),
        "invalid task completion state",
    )
    expect_integrity_error(
        db, insert_task,
        ("99999999-9999-4999-8999-999999999999",
         "77777777-7777-4777-8777-777777777777", "Orphan", now, now),
        "task with an unknown owner",
    )
    expect_integrity_error(
        db, insert_task,
        ("88888888-8888-4888-8888-888888888888", owner_a, "Bad timestamp",
         "not-a-timestamp", now),
        "non-canonical task timestamp",
    )

    key = "request-key-00001"
    request_hash = "a" * 64
    response_a = '{"id":"' + task_a + '"}'
    response_b = '{"id":"' + task_b + '"}'
    db.execute(insert_idempotency, (
        owner_a, key, request_hash, 201, response_a, now, later
    ))
    # The same opaque key is valid for a different principal.
    db.execute(insert_idempotency, (
        owner_b, key, request_hash, 201, response_b, now, later
    ))
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, key, request_hash, 201, response_a, now, later),
        "duplicate idempotency key for the same owner",
    )
    expect_integrity_error(
        db, insert_idempotency,
        ("not-a-valid-uuid-0000000000000000", key, request_hash, 201, response_a, now, later),
        "malformed idempotency owner UUID",
    )
    expect_integrity_error(
        db, insert_idempotency,
        ("77777777-7777-4777-8777-777777777777", key, request_hash, 201, response_a, now, later),
        "idempotency record with an unknown owner",
    )
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, "short", request_hash, 201, response_a, now, later),
        "short idempotency key",
    )
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, "request-key-00002", "z" * 64, 201, response_a, now, later),
        "invalid request hash",
    )
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, "request-key-00003", request_hash, 201, "not-json", now, later),
        "non-JSON idempotency response",
    )
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, "request-key-00004", request_hash, 201, response_a, later, now),
        "non-positive idempotency retention interval",
    )
    expect_integrity_error(
        db, insert_idempotency,
        (owner_a, "request-key-00005", request_hash, 201, response_a,
         "not-a-timestamp", later),
        "non-canonical idempotency timestamp",
    )

    plan = " ".join(
        row[3]
        for row in db.execute(
            "EXPLAIN QUERY PLAN SELECT id, text FROM workspace_tasks "
            "WHERE owner_id = ? ORDER BY updated_at DESC, id DESC",
            (owner_a,),
        )
    )
    require("idx_workspace_tasks_owner_updated" in plan,
            "tenant listing query does not use the expected index")

    db.execute("DELETE FROM users WHERE id = ?", (owner_a,))
    for table, owner_column in (
        ("auth_identities", "user_id"),
        ("workspace_tasks", "owner_id"),
        ("workspace_idempotency", "owner_id"),
    ):
        remaining = db.execute(
            f"SELECT count(*) FROM {table} WHERE {owner_column} = ?",
            (owner_a,),
        ).fetchone()[0]
        require(remaining == 0, f"user deletion did not cascade to {table}")

    support_ticket = "aaaaaaaa-1111-4111-8111-111111111111"
    db.execute(
        "INSERT INTO support_tickets "
        "(id, ticket_code, access_token_hash, category, subject, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (support_ticket, "MS-ABC1234567", "b" * 64, "question", "Support test", now, now),
    )
    support_idempotency_key = "123e4567-e89b-42d3-a456-426614174000"
    support_fingerprint = "e" * 64
    support_idempotency_insert = (
        "INSERT INTO support_message_idempotency "
        "(ticket_id, idempotency_key, request_fingerprint, created_at, expires_at) "
        "VALUES (?, ?, ?, ?, ?)"
    )
    db.execute(
        support_idempotency_insert,
        (support_ticket, support_idempotency_key, support_fingerprint, now, later),
    )
    require(
        db.execute(
            "SELECT request_fingerprint FROM support_message_idempotency "
            "WHERE ticket_id = ? AND idempotency_key = ?",
            (support_ticket, support_idempotency_key),
        ).fetchone() == (support_fingerprint,),
        "support reply idempotency fingerprint was not stored",
    )
    expect_integrity_error(
        db,
        support_idempotency_insert,
        (support_ticket, support_idempotency_key, support_fingerprint, now, later),
        "duplicate support reply idempotency key",
    )
    expect_integrity_error(
        db,
        support_idempotency_insert,
        (support_ticket, "bad-key", support_fingerprint, now, later),
        "malformed support reply idempotency key",
    )
    expect_integrity_error(
        db,
        support_idempotency_insert,
        (support_ticket, "223e4567-e89b-42d3-a456-426614174000", "z" * 64, now, later),
        "invalid support reply request fingerprint",
    )
    expect_integrity_error(
        db,
        support_idempotency_insert,
        ("bbbbbbbb-1111-4111-8111-111111111111", "323e4567-e89b-42d3-a456-426614174000", support_fingerprint, now, later),
        "support reply idempotency record with unknown ticket",
    )
    initial_status_event = db.execute(
        "SELECT from_status, to_status, created_at FROM support_ticket_status_events "
        "WHERE ticket_id = ? ORDER BY id",
        (support_ticket,),
    ).fetchall()
    require(initial_status_event == [(None, "open", now)],
            "support ticket creation did not record its baseline status")

    db.execute(
        "UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?",
        ("in_progress", later, support_ticket),
    )
    db.execute(
        "UPDATE support_tickets SET status = ?, updated_at = ? WHERE id = ?",
        ("in_progress", "2026-11-08T10:00:00.000Z", support_ticket),
    )
    status_history = db.execute(
        "SELECT from_status, to_status, created_at FROM support_ticket_status_events "
        "WHERE ticket_id = ? ORDER BY id",
        (support_ticket,),
    ).fetchall()
    require(
        status_history == [
            (None, "open", now),
            ("open", "in_progress", later),
        ],
        "support status history did not record only real transitions",
    )

    db.execute(
        "INSERT INTO support_messages (id, ticket_id, sender_role, body, created_at) "
        "VALUES (?, ?, ?, ?, ?)",
        ("bbbbbbbb-2222-4222-8222-222222222222", support_ticket, "user", "Help", now),
    )
    expect_integrity_error(
        db,
        "INSERT INTO support_messages (id, ticket_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?)",
        ("cccccccc-3333-4333-8333-333333333333", support_ticket, "owner", "Invalid role", now),
        "invalid support sender role",
    )
    expect_integrity_error(
        db,
        "INSERT INTO support_tickets (id, ticket_code, access_token_hash, category, subject, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ("dddddddd-4444-4444-8444-444444444444", "MS-BAD0000000", "c" * 64, "invalid", "Bad category", now, now),
        "invalid support category",
    )
    db.execute("INSERT INTO api_rate_limits VALUES (?, ?, ?, ?)", ("d" * 64, 100, 1, 200))
    require(
        db.execute("SELECT count(*) FROM support_messages WHERE ticket_id = ?", (support_ticket,)).fetchone()[0] == 1,
        "support message relation failed",
    )
    db.execute("DELETE FROM support_tickets WHERE id = ?", (support_ticket,))
    require(
        db.execute("SELECT count(*) FROM support_messages WHERE ticket_id = ?", (support_ticket,)).fetchone()[0] == 0,
        "ticket deletion did not cascade to support messages",
    )
    require(
        db.execute(
            "SELECT count(*) FROM support_ticket_status_events WHERE ticket_id = ?",
            (support_ticket,),
        ).fetchone()[0] == 0,
        "ticket deletion did not cascade to status history",
    )
    require(
        db.execute(
            "SELECT count(*) FROM support_message_idempotency WHERE ticket_id = ?",
            (support_ticket,),
        ).fetchone()[0] == 0,
        "ticket deletion did not cascade to support reply idempotency",
    )

    require(not db.execute("PRAGMA foreign_key_check").fetchall(),
            "foreign key integrity check failed")
    require(db.execute("PRAGMA integrity_check").fetchone()[0] == "ok",
            "SQLite integrity check failed")
    
    # Analytics stores only fixed daily aggregate dimensions; no identity or free text.
    analytics_date = now[:10]
    db.execute(
        "INSERT INTO privacy_safe_analytics_daily VALUES (?, ?, ?, ?, ?)",
        (analytics_date, "page_view", "home", 1, now),
    )
    db.execute(
        """INSERT INTO privacy_safe_analytics_daily
        (event_date,event_type,route_key,event_count,updated_at)
        VALUES (?,?,?,?,?) ON CONFLICT(event_date,event_type,route_key)
        DO UPDATE SET event_count=MIN(event_count+1,10000000),updated_at=excluded.updated_at""",
        (analytics_date, "page_view", "home", 1, later),
    )
    require(
        db.execute(
            "SELECT event_count FROM privacy_safe_analytics_daily WHERE event_date=? AND event_type='page_view' AND route_key='home'",
            (analytics_date,),
        ).fetchone()[0] == 2,
        "daily analytics upsert did not aggregate the event count",
    )
    expect_integrity_error(
        db,
        "INSERT INTO privacy_safe_analytics_daily VALUES (?, ?, ?, ?, ?)",
        (analytics_date, "unknown_event", "home", 1, now),
        "unknown analytics event type",
    )
    expect_integrity_error(
        db,
        "INSERT INTO privacy_safe_analytics_daily VALUES (?, ?, ?, ?, ?)",
        ("2026-ab-06", "page_view", "home", 1, now),
        "malformed analytics date",
    )
    expect_integrity_error(
        db,
        "INSERT INTO privacy_safe_analytics_daily VALUES (?, ?, ?, ?, ?)",
        (analytics_date, "page_view", "arbitrary-user-route", 1, now),
        "unapproved analytics route",
    )
    expect_integrity_error(
        db,
        "INSERT INTO privacy_safe_analytics_daily VALUES (?, ?, ?, ?, ?)",
        (analytics_date, "page_view", "home", 10000001, now),
        "unbounded analytics aggregate count",
    )
    expect_integrity_error(
        db,
        "UPDATE privacy_safe_analytics_daily SET route_key='projects' WHERE event_date=? AND event_type='page_view' AND route_key='home'",
        (analytics_date,),
        "mutable analytics aggregate dimensions",
    )
    db.execute("DELETE FROM privacy_safe_analytics_daily WHERE event_date < date('now','-90 days')")
    require(
        db.execute("SELECT count(*) FROM privacy_safe_analytics_daily WHERE event_date=?", (analytics_date,)).fetchone()[0] == 1,
        "analytics retention cleanup removed a current aggregate",
    )


    # Public-only HUB relay: exact scope, expiring pairing, replay protection,
    # one-use poll credentials, bounded leases and short-lived retention.
    challenge_id = "11111111-1111-4111-8111-111111111111"
    connector_id = "22222222-2222-4222-8222-222222222222"
    relay_request_id = "33333333-3333-4333-8333-333333333333"
    challenge = (
        challenge_id, "a" * 64, connector_id, "preview",
        "https://app.example.test", '["public_assistant:process"]',
        "admin@example.test", 100, 400, None,
    )
    db.execute(
        """INSERT INTO hub_connector_challenges
        (challenge_id,challenge_hash,connector_id,environment,site_origin,
         requested_scopes_json,created_by,created_at,expires_at,used_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)""",
        challenge,
    )
    expect_integrity_error(
        db,
        """INSERT INTO hub_connector_challenges
        (challenge_id,challenge_hash,connector_id,environment,site_origin,
         requested_scopes_json,created_by,created_at,expires_at,used_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)""",
        ("44444444-4444-4444-8444-444444444444", "b" * 64,
         "55555555-5555-4555-8555-555555555555", "preview",
         "https://app.example.test", '["tasks:create"]',
         "admin@example.test", 100, 400, None),
        "non-public relay pairing scope",
    )
    connector = (
        connector_id, challenge_id, "preview", "https://app.example.test",
        "A" * 43, '["public_assistant:process"]', "1", "0.1.0",
        "healthy", "active", 100, 100, None,
    )
    db.execute(
        """INSERT INTO hub_connectors
        (connector_id,challenge_id,environment,site_origin,public_key,
         scopes_json,protocol_version,connector_version,health_state,status,
         created_at,last_seen_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        connector,
    )
    expect_integrity_error(
        db,
        """INSERT INTO hub_connectors
        (connector_id,challenge_id,environment,site_origin,public_key,
         scopes_json,protocol_version,connector_version,health_state,status,
         created_at,last_seen_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("66666666-6666-4666-8666-666666666666", challenge_id, "preview",
         "https://app.example.test", "A" * 43, '["memory:read"]',
         "1", "0.1.0", "healthy", "active", 100, 100, None),
        "connector scope outside the public assistant contract",
    )

    db.execute(
        "UPDATE hub_connector_challenges SET used_at=? WHERE challenge_id=?",
        (110, challenge_id),
    )
    db.execute(
        "DELETE FROM hub_connector_challenges WHERE expires_at<=? AND (used_at IS NULL OR used_at<=?)",
        (500, 500 - 86400),
    )
    require(
        db.execute("SELECT count(*) FROM hub_connector_challenges WHERE challenge_id=?", (challenge_id,)).fetchone()[0] == 1
        and db.execute("SELECT count(*) FROM hub_connectors WHERE connector_id=?", (connector_id,)).fetchone()[0] == 1,
        "recently used pairing challenge was deleted too early",
    )
    db.execute(
        "DELETE FROM hub_connector_challenges WHERE expires_at<=? AND (used_at IS NULL OR used_at<=?)",
        (90000, 90000 - 86400),
    )
    require(
        db.execute("SELECT count(*) FROM hub_connector_challenges WHERE challenge_id=?", (challenge_id,)).fetchone()[0] == 0
        and db.execute("SELECT challenge_id FROM hub_connectors WHERE connector_id=?", (connector_id,)).fetchone()[0] is None,
        "expired pairing metadata was not purged without deleting its connector",
    )
    db.execute(
        "INSERT INTO hub_connector_nonces VALUES (?, ?, ?, ?)",
        (connector_id, "c" * 64, 100, 220),
    )
    expect_integrity_error(
        db,
        "INSERT INTO hub_connector_nonces VALUES (?, ?, ?, ?)",
        (connector_id, "c" * 64, 101, 221),
        "replayed connector nonce",
    )
    db.execute(
        """INSERT INTO hub_assistant_relay_requests
        (request_id,connector_id,environment,site_origin,message,
         public_context_json,poll_credential_hash,poll_credential_expires_at,
         status,request_expires_at,lease_batch_id,lease_token_hash,lease_until,
         attempt_count,response_text,response_sources_json,completion_digest,
         created_at,completed_at,purge_after)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (relay_request_id, connector_id, "preview", "https://app.example.test",
         "A public question", "[]", "d" * 64, 220, "pending", 190,
         None, None, None, 0, None, None, None, 100, None, 400),
    )
    expect_integrity_error(
        db,
        """INSERT INTO hub_assistant_relay_requests
        (request_id,connector_id,environment,site_origin,message,
         public_context_json,poll_credential_hash,poll_credential_expires_at,
         status,request_expires_at,lease_batch_id,lease_token_hash,lease_until,
         attempt_count,response_text,response_sources_json,completion_digest,
         created_at,completed_at,purge_after)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("77777777-7777-4777-8777-777777777777", connector_id,
         "preview", "https://app.example.test", "Private memory",
         "[]", "e" * 64, 220, "pending", 190, None, "not-a-hash",
         None, 0, None, None, None, 100, None, 400),
        "malformed lease credential hash",
    )

    db.execute(
        "UPDATE hub_assistant_relay_requests SET poll_credential_hash=NULL WHERE request_id=?",
        (relay_request_id,),
    )
    require(
        db.execute("SELECT poll_credential_hash FROM hub_assistant_relay_requests WHERE request_id=?", (relay_request_id,)).fetchone()[0] is None,
        "one-time poll credential could not be consumed",
    )
    db.execute(
        """INSERT INTO hub_connector_pull_batches
        (batch_id,connector_id,input_cursor_hash,output_cursor,items_json,
         created_at,expires_at) VALUES (?,?,?,?,?,?,?)""",
        ("88888888-8888-4888-8888-888888888888", connector_id,
         "f" * 64, "opaque-cursor", '[{"request_id":"' + relay_request_id +
         '","lease_until":160}]', 100, 160),
    )
    expect_integrity_error(
        db,
        """INSERT INTO hub_connector_pull_batches
        (batch_id,connector_id,input_cursor_hash,output_cursor,items_json,
         created_at,expires_at) VALUES (?,?,?,?,?,?,?)""",
        ("99999999-9999-4999-8999-999999999999", connector_id,
         "f" * 64, "another-cursor", "[]", 101, 161),
        "duplicate connector pull cursor",
    )
    require(
        db.execute(
            "SELECT status,attempt_count,message FROM hub_assistant_relay_requests WHERE request_id=?",
            (relay_request_id,),
        ).fetchone() == ("pending", 0, "A public question"),
        "public relay request was not stored in its isolated queue",
    )
    require(
        not db.execute("PRAGMA foreign_key_check").fetchall(),
        "public relay foreign key integrity failed",
    )


    audit_event = (
        "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        "hub_connector.challenge_created",
        connector_id,
        "preview",
        "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        "/v1/admin/hub-connectors/challenges",
        "accepted",
        201,
        2,
        101,
    )
    db.execute(
        """INSERT INTO hub_connector_audit_events
        (event_id,event_type,connector_id,environment,request_id,route_template,
         outcome,status_code,elapsed_ms,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)""",
        audit_event,
    )
    expect_integrity_error(
        db,
        """INSERT INTO hub_connector_audit_events
        (event_id,event_type,connector_id,environment,request_id,route_template,
         outcome,status_code,elapsed_ms,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)""",
        ("cccccccc-cccc-4ccc-8ccc-cccccccccccc",
         "hub_connector.private_memory_read", connector_id, "preview",
         "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
         "/v1/hub-connectors/requests/pull", "accepted", 200, 1, 102),
        "unknown audit event type",
    )
    expect_integrity_error(
        db,
        "UPDATE hub_connector_audit_events SET outcome='rejected' WHERE event_id=?",
        (audit_event[0],),
        "audit event update must be rejected",
    )
    expect_integrity_error(
        db,
        "DELETE FROM hub_connector_audit_events WHERE event_id=?",
        (audit_event[0],),
        "audit event deletion must be rejected",
    )

    session_values = (
        "a" * 64, owner_legacy, "b" * 64,
        now, now, later, "2026-11-08T10:00:00.000Z", None,
    )
    db.execute(
        """INSERT INTO consumer_sessions
        (session_hash,user_id,csrf_token_hash,created_at,last_seen_at,
         idle_expires_at,absolute_expires_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?)""",
        session_values,
    )
    require(
        db.execute(
            "SELECT user_id,revoked_at FROM consumer_sessions WHERE session_hash=?",
            ("a" * 64,),
        ).fetchone() == (owner_legacy, None),
        "hashed consumer session was not stored",
    )
    expect_integrity_error(
        db,
        """INSERT INTO consumer_sessions
        (session_hash,user_id,csrf_token_hash,created_at,last_seen_at,
         idle_expires_at,absolute_expires_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?)""",
        ("not-a-hash", owner_legacy, "b" * 64, now, now, later,
         "2026-11-08T10:00:00.000Z", None),
        "malformed session hash",
    )
    expect_integrity_error(
        db,
        """INSERT INTO consumer_sessions
        (session_hash,user_id,csrf_token_hash,created_at,last_seen_at,
         idle_expires_at,absolute_expires_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?)""",
        ("c" * 64, owner_legacy, "not-a-hash", now, now, later,
         "2026-11-08T10:00:00.000Z", None),
        "malformed CSRF token hash",
    )
    expect_integrity_error(
        db,
        """INSERT INTO consumer_sessions
        (session_hash,user_id,csrf_token_hash,created_at,last_seen_at,
         idle_expires_at,absolute_expires_at,revoked_at)
        VALUES (?,?,?,?,?,?,?,?)""",
        ("d" * 64, "99999999-9999-4999-8999-999999999999", "e" * 64,
         now, now, later, "2026-11-08T10:00:00.000Z", None),
        "session for an unknown principal",
    )
    db.execute(
        "UPDATE consumer_sessions SET revoked_at=? WHERE session_hash=?",
        (later, "a" * 64),
    )
    require(
        db.execute(
            "SELECT revoked_at FROM consumer_sessions WHERE session_hash=?",
            ("a" * 64,),
        ).fetchone()[0] == later,
        "consumer session revocation was not persisted",
    )
    require(
        not db.execute("PRAGMA foreign_key_check").fetchall(),
        "consumer session foreign key integrity failed",
    )

    print(
        "D1 migration tests passed: "
        f"{len(files)} migration(s), {len(tables)} tables, "
        f"{len(indexes)} indexes; backfill, identity uniqueness, "
        "tenant filtering, foreign keys, cascades, constraints, "
        "idempotency, support reply deduplication, ticket constraints, message cascades, append-only support/admin audit, versioned content publishing, immutable revisions, privacy-safe analytics aggregation, fixed dimensions, retention, rate limits and query plan verified."
    )
    db.close()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # Keep CI failure concise and actionable.
        print(f"D1 migration tests failed: {error}", file=sys.stderr)
        raise
