import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.cloudflare.com/client/v4";
export const REQUIRED_PRODUCTION_MIGRATIONS = Object.freeze([
  "0001_workspace_tasks.sql",
  "0002_principal_identity_foreign_keys.sql",
  "0003_support_inbox.sql",
  "0004_support_retention_runs.sql",
  "0005_support_ticket_status_history.sql",
  "0006_support_message_idempotency.sql",
  "0007_admin_audit_events.sql"
]);

export function assertRequiredMigrations(rows, required = REQUIRED_PRODUCTION_MIGRATIONS) {
  if (!Array.isArray(rows)) throw new Error("Production D1 migration ledger response is invalid.");
  const applied = new Set(rows.map(row => row && typeof row.name === "string" ? row.name : null).filter(Boolean));
  const missing = required.filter(name => !applied.has(name));
  if (missing.length) {
    throw new Error("Production D1 is missing required migrations: " + missing.join(", ") + ". Apply and verify the reviewed additive migration before deploying this Worker version.");
  }
  return { verified: true, applied: required.slice() };
}

export async function verifyProductionMigrationLedger({
  token,
  accountId,
  databaseId,
  fetchImpl = fetch,
  required = REQUIRED_PRODUCTION_MIGRATIONS
} = {}) {
  if (!token || !/^[0-9a-f]{32}$/i.test(accountId || "") || !/^[0-9a-f-]{36}$/i.test(databaseId || "")) {
    throw new Error("Cloudflare token, account ID and production D1 database ID are required.");
  }
  const endpoint = API + "/accounts/" + accountId + "/d1/database/" + databaseId + "/query";
  const headers = {
    Authorization: "Bearer " + token,
    Accept: "application/json",
    "Content-Type": "application/json"
  };

  async function query(sql, label) {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ sql })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.success !== true) {
      throw new Error("Production D1 " + label + " query failed (HTTP " + response.status + ").");
    }
    const result = Array.isArray(payload.result) ? payload.result[0] : payload.result;
    if (!result || result.success === false || !Array.isArray(result.results)) {
      throw new Error("Production D1 " + label + " response is invalid.");
    }
    return result.results;
  }

  // Both statements are read-only. The ledger alone is insufficient if a
  // required table was dropped or the migration record became inconsistent.
  const [migrationRows, requiredTables] = await Promise.all([
    query("SELECT name FROM d1_migrations ORDER BY name", "migration ledger"),
    query("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('support_message_idempotency','admin_audit_events') ORDER BY name", "required-tables")
  ]);
  const verified = assertRequiredMigrations(migrationRows, required);
  const presentTables = new Set(requiredTables.map(row => row && typeof row.name === "string" ? row.name : null).filter(Boolean));
  const requiredTableNames = ["support_message_idempotency", "admin_audit_events"];
  const missingTables = requiredTableNames.filter(name => !presentTables.has(name));
  if (missingTables.length) {
    throw new Error("Production D1 is missing required tables: " + missingTables.join(", ") + ". Verify the reviewed additive migration before deploying this Worker version.");
  }
  return { ...verified, requiredTables: requiredTableNames };
}

async function main() {
  const result = await verifyProductionMigrationLedger({
    token: process.env.CLOUDFLARE_API_TOKEN,
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    databaseId: process.env.CLOUDFLARE_D1_DATABASE_ID
  });
  console.log("Production D1 migration ledger verified: " + result.applied.join(", "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
