import test from "node:test";
import assert from "node:assert/strict";
import {
  REQUIRED_PRODUCTION_MIGRATIONS,
  REQUIRED_PRODUCTION_TABLES,
  assertRequiredMigrations,
  assertRequiredTables,
  verifyProductionMigrationLedger
} from "./verify-production-migrations.mjs";

test("accepts a complete production migration ledger", () => {
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name }));
  assert.deepEqual(assertRequiredMigrations(rows).applied, REQUIRED_PRODUCTION_MIGRATIONS);
});

test("fails closed when the privacy-safe analytics migration is missing", () => {
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.slice(0, -1).map(name => ({ name }));
  assert.throws(() => assertRequiredMigrations(rows), /0009_privacy_safe_analytics\.sql/);
});

test("requires the tables used by the deployed readiness contract", () => {
  assert.deepEqual(assertRequiredTables(REQUIRED_PRODUCTION_TABLES.map(name => ({ name }))).tables, REQUIRED_PRODUCTION_TABLES);
  assert.throws(() => assertRequiredTables(REQUIRED_PRODUCTION_TABLES.filter(name => name !== "privacy_safe_analytics_daily").map(name => ({ name }))), /privacy_safe_analytics_daily/);
});

test("queries only the production migration ledger and required table inventory", async () => {
  const requests = [];
  const result = await verifyProductionMigrationLedger({
    token: "test-token",
    accountId: "ae50292f7e60c0d6d0052727e61c4033",
    databaseId: "87c15170-7995-4929-b00c-20b5b491c05f",
    fetchImpl: async (url, options) => {
      requests.push({ url, options });
      const sql = JSON.parse(options.body).sql;
      const rows = sql.startsWith("SELECT name FROM d1_migrations")
        ? REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name }))
        : REQUIRED_PRODUCTION_TABLES.map(name => ({ name }));
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, result: [{ success: true, results: rows }] })
      };
    }
  });
  assert.equal(result.verified, true);
  assert.deepEqual(result.applied, REQUIRED_PRODUCTION_MIGRATIONS);
  assert.deepEqual(result.tables, REQUIRED_PRODUCTION_TABLES);
  assert.equal(requests.length, 2);
  assert.ok(requests.every(request => request.options.signal instanceof AbortSignal));
  assert.ok(requests.every(request => request.options.signal.aborted === false));
  for (const request of requests) {
    assert.match(request.url, /\/d1\/database\/87c15170-7995-4929-b00c-20b5b491c05f\/query$/);
    assert.equal(request.options.method, "POST");
    assert.match(request.options.headers.Authorization, /^Bearer /);
  }
  assert.deepEqual(JSON.parse(requests[0].options.body), { sql: "SELECT name FROM d1_migrations ORDER BY name" });
  assert.deepEqual(JSON.parse(requests[1].options.body), {
    sql: "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('support_message_idempotency','admin_audit_events','content_entries','content_revisions','admin_content_audit_events','privacy_safe_analytics_daily') ORDER BY name"
  });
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
  }), /preflight response is invalid/);
});
