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
  const rows = REQUIRED_PRODUCTION_MIGRATIONS.slice(0, -1).map(name => ({ name }));
  assert.throws(() => assertRequiredMigrations(rows), /0006_support_message_idempotency\.sql/);
});

test("queries only the production migration ledger through the configured D1 binding", async () => {
  let captured;
  const result = await verifyProductionMigrationLedger({
    token: "test-token",
    accountId: "ae50292f7e60c0d6d0052727e61c4033",
    databaseId: "87c15170-7995-4929-b00c-20b5b491c05f",
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          result: [{ success: true, results: REQUIRED_PRODUCTION_MIGRATIONS.map(name => ({ name })) }]
        })
      };
    }
  });
  assert.equal(result.verified, true);
  assert.match(captured.url, /\/d1\/database\/87c15170-7995-4929-b00c-20b5b491c05f\/query$/);
  assert.equal(captured.options.method, "POST");
  assert.deepEqual(JSON.parse(captured.options.body), { sql: "SELECT name FROM d1_migrations ORDER BY name" });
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
