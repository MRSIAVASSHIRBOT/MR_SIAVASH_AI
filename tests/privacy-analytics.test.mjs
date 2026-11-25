import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const [main, privacy, gateway, migration, openapi] = await Promise.all([
  readFile(new URL("assets/js/main.js", root), "utf8"),
  readFile(new URL("privacy.html", root), "utf8"),
  readFile(new URL("cloudflare/gateway/src/index.js", root), "utf8"),
  readFile(new URL("cloudflare/gateway/migrations/0009_privacy_safe_analytics.sql", root), "utf8"),
  readFile(new URL("docs/backend/openapi.yaml", root), "utf8")
]);

test("analytics remains off by default and requires an explicit browser opt-in", () => {
  assert.match(main, /localStorage\.getItem\(consentKey\)==="granted"/);
  assert.match(main, /if\(consented\)send\(\)/);
  assert.match(main, /save\?\.addEventListener\("click"/);
  assert.match(main, /granted\?"granted":"denied"/);
  assert.match(privacy, /id="privacyAnalyticsConsent" type="checkbox"/);
  assert.doesNotMatch(privacy, /id="privacyAnalyticsConsent"[^>]*checked/i);
  assert.match(privacy, /گزارش‌گیری آماری به‌صورت پیش‌فرض خاموش است/);
});

test("the browser sends only a consented fixed route and event without credentials", () => {
  assert.match(main, /const send=\(event="page_view",eventRoute=route\)=>/);
  assert.match(main, /JSON\.stringify\(\{consent:true,event,route:eventRoute\}\)/);
  assert.match(main, /credentials:"omit"/);
  assert.match(main, /referrerPolicy:"no-referrer"/);
  assert.match(main, /cache:"no-store"/);
  assert.match(main, /\/v1\/analytics\/events/);
  assert.doesNotMatch(main, /navigator\.userAgent|document\.referrer|location\.href|client_id|device_id|session_id/i);
});

test("tool and content opens emit only fixed event and route dimensions", () => {
  assert.match(main, /send\("tool_open","tools"\)/);
  assert.match(main, /send\("content_open","content"\)/);
  assert.match(main, /event\.target\?\.closest\?\.\("\[data-tool-card\] a"\)/);
  assert.match(main, /event\.target\?\.closest\?\.\("\.content-card-link"\)/);
  assert.doesNotMatch(main, /send\([^)]*(?:slug|title|query|value)/i);
});


test("Gateway analytics accepts only fixed aggregate dimensions and consent", () => {
  assert.match(gateway, /const ANALYTICS_EVENTS=new Set\(\["page_view","tool_open","content_open","assistant_open","support_open"\]\)/);
  assert.match(gateway, /const ANALYTICS_ROUTES=new Set/);
  assert.match(gateway, /Object\.keys\(value\)\.some\(key=>!allowed\.has\(key\)\)\|\|value\.consent!==true/);
  assert.match(gateway, /INSERT INTO privacy_safe_analytics_daily/);
  assert.match(gateway, /MAX|MIN\(privacy_safe_analytics_daily\.event_count\+1,10000000\)/);
  assert.match(gateway, /DELETE FROM privacy_safe_analytics_daily WHERE event_date < date\('now', '-90 days'\)/);
});

test("analytics migration has only daily aggregate keys and forbids identity columns", () => {
  assert.match(migration, /PRIMARY KEY \(event_date, event_type, route_key\)/);
  assert.match(migration, /date\(event_date\) = event_date/);
  assert.match(migration, /event_count INTEGER NOT NULL CHECK/);
  assert.match(migration, /privacy_safe_analytics_no_update_identity/);
  const migrationSql = migration.replace(/--.*$/gm, "");
  assert.doesNotMatch(migrationSql, /user_id|device_id|session_id|referrer|user_agent|ip_address|email|prompt|message_body/i);
});

test("OpenAPI documents the consent gate and bounded aggregate reporting routes", () => {
  assert.match(openapi, /\/analytics\/events:/);
  assert.match(openapi, /\/admin\/analytics\/daily:/);
  assert.match(openapi, /PrivacySafeAnalyticsEvent/);
  assert.match(openapi, /PrivacySafeAnalyticsDaily/);
  assert.match(openapi, /cloudflareAccess/);
});
