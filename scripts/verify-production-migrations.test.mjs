import test from "node:test";
import assert from "node:assert/strict";
import {
  REQUIRED_PRODUCTION_MIGRATIONS,
  assertRequiredMigrations,
  verifyProductionMigrationLedger
} from "./verify-production-migrations.mjs";

test("accepts a complete production migration ledger", () => {
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name }));
  assert.deepEqual(assertRequiredMigrations(rows).applied, REQUIRED_PRODUCTION_MIGRATIONS);
});

test("fails closed when the newest idempotency migration is missing", () => {
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.filter(name => name !== "0006_support_message_idempotency.sql").map(name => ({ name }));
  assert.throws(() => assertRequiredMigrations(rows), /0006_support_message_idempotency\.sql/);
});

test("fails closed when the administrator audit migration is missing", () => {
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.filter(name => name !== "0007_admin_audit_events.sql").map(name => ({ name }));
  assert.throws(() => assertRequiredMigrations(rows), /0007_admin_audit_events\\.sql/);
});

test("checks the production migration ledger and required table using read-only D1 queries", async () => {
  const captured = [];
  const result = await verifyProductionMigrationLedger({
    token: "test-token",
    accountId: "ae50292f7e60c0d6d0052727e61c4033",
    databaseId: "87c15170-7995-4929-b00c-20b5b491c05f",
    fetchImpl: async (url, options) => {
      const sql = JSON.parse(options.body).sql;
      captured.push({ url, options, sql });
      const rows = sql.includes("d1_migrations")
        ? REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name }))
        : [{ name: "support_message_idempotency" }, { name: "admin_audit_events" }];
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          result: [{ success: true, results: rows }]
        })
      };
    }
  });
  assert.equal(result.verified, true);
  assert.deepEqual(result.requiredTables, ["support_message_idempotency", "admin_audit_events"]);
  assert.equal(captured.length, 2);
  assert.ok(captured.every(item => item.url.endsWith("/d1/database/87c15170-7995-4929-b00c-20b5b491c05f/query")));
  assert.ok(captured.every(item => item.options.method === "POST"));
  assert.ok(captured.every(item => /^SELECT\\s/i.test(item.sql)));
  assert.ok(captured.some(item => item.sql === "SELECT name FROM d1_migrations ORDER BY name"));
  assert.ok(captured.some(item => item.sql.includes("sqlite_master") && item.sql.includes("support_message_idempotency") && item.sql.includes("admin_audit_events")));
});

test("fails closed when the migration ledger is complete but the required table is missing", async () => {
  await assert.rejects(() => verifyProductionMigrationLedger({
    token: "test-token",
    accountId: "ae50292f7e60c0d6d0052727e61c4033",
    databaseId: "87c15170-7995-4929-b00c-20b5b491c05f",
    fetchImpl: async (_url, options) => {
      const sql = JSON.parse(options.body).sql;
      const rows = sql.includes("d1_migrations")
        ? REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name }))
        : [{ name: "support_message_idempotency" }];
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: [{ success: true, results: rows }] })
      };
    }
  }), /missing required tables: admin_audit_events/);
});

test("does not accept a failed D1 query envelope", async () => {
  await assert.rejects(() => verifyProductionMigrationLedger({
    token: "test-token",
    accountId: "ae50292f7e60c0d6d0052727e61c4033",
    databaseId: "87c15170-7995-4929-b00c-20b5b491c05f",
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: [{ success: false, results: [] }] })
    })
  }), /response is invalid/);
});
