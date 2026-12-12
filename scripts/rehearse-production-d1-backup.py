#!/usr/bin/env python3
"""Rehearse a Production D1 SQL export without exposing or mutating live data.

The SQL dump is restored into an isolated in-memory SQLite database. The script
checks the existing 0001-0009 ledger, fingerprints every user table, applies
migration 0010 to the clone only when it is not already applied, and proves
existing records remain byte-for-byte equivalent at the SQLite value level.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sqlite3
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS_DIR = ROOT / "cloudflare" / "gateway" / "migrations"
EXPECTED_BASELINE = tuple(
    f"{number:04d}_{name}.sql"
    for number, name in (
        (1, "workspace_tasks"),
        (2, "principal_identity_foreign_keys"),
        (3, "support_inbox"),
        (4, "support_retention_runs"),
        (5, "support_ticket_status_history"),
        (6, "support_message_idempotency"),
        (7, "admin_audit_events"),
        (8, "content_publishing"),
        (9, "privacy_safe_analytics"),
    )
)
TARGET_MIGRATION = "0010_public_hub_query_relay.sql"
EXPECTED_NEW_TABLES = frozenset(
    {
        "hub_connector_challenges",
        "hub_connectors",
        "hub_connector_nonces",
        "hub_assistant_relay_requests",
        "hub_connector_pull_batches",
        "hub_connector_audit_events",
    }
)
SYNTHETIC_TIME = "2026-12-04T10:00:00.000Z"


def require(condition: bool, message: str) -> None:
    if not condition:
        raise RuntimeError(message)


def open_restored_database(sql_dump: str) -> sqlite3.Connection:
    connection = sqlite3.connect(":memory:")
    connection.execute("PRAGMA foreign_keys = OFF")
    try:
        connection.executescript(sql_dump)
        connection.execute("PRAGMA foreign_keys = ON")
        integrity = connection.execute("PRAGMA integrity_check").fetchone()
        require(integrity == ("ok",), "Restored backup failed SQLite integrity_check.")
        return connection
    except Exception:
        connection.close()
        raise


def table_names(connection: sqlite3.Connection) -> set[str]:
    return {
        row[0]
        for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table' "
            "AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'"
        )
    }


def migration_ledger(connection: sqlite3.Connection) -> list[str]:
    require(
        "d1_migrations" in table_names(connection),
        "Backup does not contain the D1 migration ledger.",
    )
    columns = {
        row[1] for row in connection.execute("PRAGMA table_info(d1_migrations)")
    }
    require("name" in columns, "D1 migration ledger has no name column.")
    return [
        row[0]
        for row in connection.execute(
            "SELECT name FROM d1_migrations ORDER BY name"
        )
    ]


def assert_baseline_ledger(connection: sqlite3.Connection) -> None:
    applied = set(migration_ledger(connection))
    missing = [name for name in EXPECTED_BASELINE if name not in applied]
    require(not missing, "Production backup is missing expected applied migrations: " + ", ".join(missing))
    unexpected = [
        name for name in applied
        if name not in EXPECTED_BASELINE and name != TARGET_MIGRATION
    ]
    require(
        not unexpected,
        "Production backup contains unrecognized migration entries; stop for review.",
    )


def encode_sql_value(value: Any) -> Any:
    if isinstance(value, bytes):
        return {"__blob_sha256__": hashlib.sha256(value).hexdigest(), "length": len(value)}
    return value


def table_fingerprints(connection: sqlite3.Connection) -> dict[str, str]:
    fingerprints: dict[str, str] = {}
    for table in sorted(table_names(connection) - {"d1_migrations"}):
        escaped = table.replace('"', '""')
        cursor = connection.execute(f'SELECT * FROM "{escaped}"')
        serialized_rows = [
            json.dumps(
                [encode_sql_value(value) for value in row],
                ensure_ascii=False,
                sort_keys=True,
                separators=(",", ":"),
            )
            for row in cursor.fetchall()
        ]
        serialized_rows.sort()
        digest = hashlib.sha256("\n".join(serialized_rows).encode("utf-8")).hexdigest()
        fingerprints[table] = digest
    return fingerprints


def apply_target_migration_to_clone(connection: sqlite3.Connection) -> bool:
    if TARGET_MIGRATION in migration_ledger(connection):
        return False
    migration_path = MIGRATIONS_DIR / TARGET_MIGRATION
    require(migration_path.is_file(), "Migration file is missing from reviewed source: " + TARGET_MIGRATION)
    connection.executescript(migration_path.read_text(encoding="utf-8"))
    connection.execute("INSERT INTO d1_migrations (name) VALUES (?)", (TARGET_MIGRATION,))
    return True


def verify_rehearsal(sql_dump: str) -> dict[str, int]:
    connection = open_restored_database(sql_dump)
    try:
        assert_baseline_ledger(connection)
        baseline_ledger = migration_ledger(connection)
        target_was_applied = TARGET_MIGRATION in baseline_ledger
        before = table_fingerprints(connection)
        before_tables = table_names(connection)

        applied_now = apply_target_migration_to_clone(connection)

        after_ledger = set(migration_ledger(connection))
        expected_all = set(EXPECTED_BASELINE) | {TARGET_MIGRATION}
        require(
            expected_all.issubset(after_ledger),
            "Rehearsed clone does not contain migration ledger entries 0001-0010.",
        )
        after_tables = table_names(connection)
        if not target_was_applied:
            require(
                after_tables - before_tables >= EXPECTED_NEW_TABLES,
                "Rehearsed clone did not create all migration 0010 relay tables.",
            )
        else:
            require(
                EXPECTED_NEW_TABLES <= after_tables,
                "Backup records migration 0010 but is missing one or more relay tables.",
            )
        after = table_fingerprints(connection)
        changed = [
            table for table, digest in before.items()
            if after.get(table) != digest
        ]
        require(
            not changed,
            "A pending migration changed existing Production table data: " + ", ".join(changed),
        )
        foreign_key_errors = connection.execute("PRAGMA foreign_key_check").fetchall()
        require(
            not foreign_key_errors,
            "Rehearsed database has foreign-key violations.",
        )
        integrity = connection.execute("PRAGMA integrity_check").fetchone()
        require(
            integrity == ("ok",),
            "Rehearsed database failed SQLite integrity_check.",
        )
        return {
            "applied_migrations_before": len(baseline_ledger),
            "new_migrations": int(applied_now),
            "preserved_tables": len(before),
            "verified_relay_tables": len(EXPECTED_NEW_TABLES),
        }
    finally:
        connection.close()


def synthetic_backup(already_applied: bool = False) -> str:
    connection = sqlite3.connect(":memory:")
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute(
        "CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, "
        "name TEXT, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    )
    for filename in EXPECTED_BASELINE:
        connection.executescript((MIGRATIONS_DIR / filename).read_text(encoding="utf-8"))
        connection.execute("INSERT INTO d1_migrations (name) VALUES (?)", (filename,))
        if filename == EXPECTED_BASELINE[0]:
            connection.execute(
                "INSERT INTO workspace_tasks (id, owner_id, text, created_at, updated_at) "
                "VALUES (?, ?, ?, ?, ?)",
                (
                    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
                    "11111111-1111-4111-8111-111111111111",
                    "Synthetic task used only by the backup rehearsal test",
                    SYNTHETIC_TIME,
                    SYNTHETIC_TIME,
                ),
            )
        if filename == EXPECTED_BASELINE[2]:
            ticket_id = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
            connection.execute(
                "INSERT INTO support_tickets "
                "(id, ticket_code, access_token_hash, category, subject, contact_email, "
                "status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    ticket_id,
                    "MS-TEST123456",
                    "a" * 64,
                    "question",
                    "Synthetic ticket",
                    None,
                    "open",
                    SYNTHETIC_TIME,
                    SYNTHETIC_TIME,
                ),
            )
            connection.execute(
                "INSERT INTO support_messages "
                "(id, ticket_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?)",
                (
                    "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
                    ticket_id,
                    "user",
                    "Synthetic support message; no real user data.",
                    SYNTHETIC_TIME,
                ),
            )
    if already_applied:
        migration_path = MIGRATIONS_DIR / TARGET_MIGRATION
        connection.executescript(migration_path.read_text(encoding="utf-8"))
        connection.execute("INSERT INTO d1_migrations (name) VALUES (?)", (TARGET_MIGRATION,))
    connection.commit()
    dump = "\n".join(connection.iterdump())
    connection.close()
    return dump


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--backup-sql", type=Path)
    args = parser.parse_args()

    if args.self_test:
        first_application = verify_rehearsal(synthetic_backup())
        repeat_application = verify_rehearsal(synthetic_backup(already_applied=True))
        print(
            "Synthetic Production D1 backup rehearsal passed for pending and already-applied 0010 states: "
            + json.dumps({
                "pending_0010": first_application,
                "already_applied_0010": repeat_application,
            }, sort_keys=True)
        )
        return 0

    require(args.backup_sql is not None, "Provide --backup-sql or use --self-test.")
    sql_dump = args.backup_sql.read_text(encoding="utf-8")
    require(bool(sql_dump.strip()), "Production D1 export is empty.")
    result = verify_rehearsal(sql_dump)
    # Do not log SQL, row values, table names containing user content, or ticket data.
    print(
        "Production D1 backup rehearsal passed: "
        + json.dumps(result, sort_keys=True)
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print("Production D1 backup rehearsal failed: " + str(error), file=sys.stderr)
        raise SystemExit(1)
