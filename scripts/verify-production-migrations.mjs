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
  "0007_admin_audit_events.sql",
  "0008_content_publishing.sql",
  "0009_privacy_safe_analytics.sql",
  "0010_public_hub_query_relay.sql"
]);
export const REQUIRED_PRODUCTION_TABLES = Object.freeze([
  "support_message_idempotency",
  "admin_audit_events",
  "content_entries",
  "content_revisions",
  "admin_content_audit_events",
  "privacy_safe_analytics_daily",
  "hub_connector_challenges",
  "hub_connectors",
  "hub_connector_nonces",
  "hub_assistant_relay_requests",
  "hub_connector_pull_batches",
  "hub_connector_audit_events"
]);

export function assertRequiredMigrations(rows, required = REQUIRED_PRODUCTION_MIGRATIONS) {
  if (!Array.isArray(rows)) throw new Error("Production D1 migration ledger response is invalid.");
  const applied = new Set(rows.map(row => row && typeof row.name === "string" ? row.name : null).filter(Boolean));
  const missing = required.filter(name => !applied.has(name));
  if (missing.length) {
    throw new Error("Production D1 is missing required migrations: " + missing.join(", ") + ". Apply and verify the reviewed additive migrations before deploying this Worker version.");
  }
  return { verified: true, applied: required.slice() };
}

export function assertRequiredTables(rows, required = REQUIRED_PRODUCTION_TABLES) {
  if (!Array.isArray(rows)) throw new Error("Production D1 table inventory response is invalid.");
  const present = new Set(rows.map(row => row && typeof row.name === "string" ? row.name : null).filter(Boolean));
  const missing = required.filter(name => !present.has(name));
  if (missing.length) {
    throw new Error("Production D1 is missing required tables: " + missing.join(", ") + ". Apply and verify the reviewed additive migrations before deploying this Worker version.");
  }
  return { verified: true, tables: required.slice() };
}

export async function verifyProductionMigrationLedger({
  token,
  accountId,
  databaseId,
  fetchImpl = fetch,
  required = REQUIRED_PRODUCTION_MIGRATIONS,
  requiredTables = REQUIRED_PRODUCTION_TABLES,
  timeoutMs = 15_000
} = {}) {
  if (!token || !/^[0-9a-f]{32}$/i.test(accountId || "") || !/^[0-9a-f-]{36}$/i.test(databaseId || "")) {
    throw new Error("Cloudflare token, account ID and production D1 database ID are required.");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) {
    throw new Error("Production D1 preflight timeout must be between 1 and 60000 milliseconds.");
  }
  async function query(sql) {
    const response = await fetchImpl(API + "/accounts/" + accountId + "/d1/database/" + databaseId + "/query", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ sql }),
      signal: AbortSignal.timeout(timeoutMs)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.success !== true) {
      throw new Error("Production D1 read-only preflight query failed (HTTP " + response.status + ").");
    }
    const result = Array.isArray(payload.result) ? payload.result[0] : payload.result;
    if (!result || result.success === false || !Array.isArray(result.results)) {
      throw new Error("Production D1 preflight response is invalid.");
    }
    return result.results;
  }
  const migrations = assertRequiredMigrations(
    await query("SELECT name FROM d1_migrations ORDER BY name"),
    required
  );
  const tables = assertRequiredTables(
    await query("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('support_message_idempotency','admin_audit_events','content_entries','content_revisions','admin_content_audit_events','privacy_safe_analytics_daily','hub_connector_challenges','hub_connectors','hub_connector_nonces','hub_assistant_relay_requests','hub_connector_pull_batches','hub_connector_audit_events') ORDER BY name"),
    requiredTables
  );
  return { verified: true, applied: migrations.applied, tables: tables.tables };
}

async function main() {
  const result = await verifyProductionMigrationLedger({
    token: process.env.CLOUDFLARE_API_TOKEN,
    accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
    databaseId: process.env.CLOUDFLARE_D1_DATABASE_ID
  });
  console.log("Production D1 preflight verified: " + result.applied.join(", ") + "; tables: " + result.tables.join(", "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
