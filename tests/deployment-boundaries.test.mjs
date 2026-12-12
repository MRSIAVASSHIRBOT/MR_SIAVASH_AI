import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [architecture,gatewayReadme,backendGuide,roadmap,releaseStatus,security,adminPage,workerSource,releaseWorkflow,releaseScript,previewSmokeWorkflow,previewReleaseWorkflow,supportClient] = await Promise.all([
  readFile(new URL("../docs/ARCHITECTURE.md", import.meta.url), "utf8"),
  readFile(new URL("../cloudflare/gateway/README.md", import.meta.url), "utf8"),
  readFile(new URL("../docs/backend/README.md", import.meta.url), "utf8"),
  readFile(new URL("../docs/ROADMAP.md", import.meta.url), "utf8"),
  readFile(new URL("../docs/RELEASE_STATUS.md", import.meta.url), "utf8"),
  readFile(new URL("../SECURITY.md", import.meta.url), "utf8"),
  readFile(new URL("../admin-support.html", import.meta.url), "utf8"),
  readFile(new URL("../cloudflare/gateway/src/index.js", import.meta.url), "utf8"),
  readFile(new URL("../.github/workflows/gateway-production.yml", import.meta.url), "utf8"),
  readFile(new URL("../scripts/deploy-production-worker.mjs", import.meta.url), "utf8"),
  readFile(new URL("../.github/workflows/gateway-preview-smoke.yml", import.meta.url), "utf8"),
  readFile(new URL("../.github/workflows/gateway-preview.yml", import.meta.url), "utf8"),
  readFile(new URL("../support.js", import.meta.url), "utf8")
]);

test("production documentation distinguishes deployed routes from current source and preview", () => {
  for (const doc of [architecture, gatewayReadme, backendGuide, roadmap, security]) {
    assert.match(doc, /production Worker/i);
    assert.match(doc, /preview Worker/i);
    assert.match(doc, /Workers AI/i);
    assert.match(doc, /retention/i);
  }
  assert.match(gatewayReadme, /100% of production traffic/);
  assert.match(gatewayReadme, /version 12/);
  assert.match(gatewayReadme, /mode: ai_grounded/);
  assert.ok(gatewayReadme.includes("GET /v1/modules"));
  assert.match(gatewayReadme, /POST.*v1\/support\/tickets/);
  assert.match(gatewayReadme, /explicit privacy acknowledgement/i);
  assert.match(gatewayReadme, /Historical production snapshot — 2026-11-10/);
  assert.match(gatewayReadme, /SUPPORT_RETENTION_DAYS=90/);
  assert.match(gatewayReadme, /daily.*0 3.*UTC schedule/);
  assert.match(gatewayReadme, /Preview Worker traffic is at 100%/);
  assert.match(gatewayReadme, /AI.*Workers AI/);
  assert.ok(roadmap.includes("Verified GitHub Pages publication snapshot — 2026-11-21 18:47 UTC (historical, not a live HEAD pointer)"));
  assert.ok(roadmap.includes("fb216eaf10d04a0a0b6c1092640a5c2f72d4af8d"));
  assert.ok(releaseStatus.includes("fb216eaf10d04a0a0b6c1092640a5c2f72d4af8d"));
  assert.ok(releaseStatus.includes("44937374557"));
  assert.ok(roadmap.includes("Main Quality / Pages run [44937374557]"));
  assert.ok(roadmap.includes("Preview Runtime Smoke"));
  assert.ok(roadmap.includes("no fresh Cloudflare control-plane version/source readback"));
  assert.ok(roadmap.includes("Production Worker releases and D1 changes remain independently gated"));
  assert.doesNotMatch(gatewayReadme, /Production has no Workers AI binding/i);
  assert.doesNotMatch(roadmap, /production environment has no scheduled retention cron or Workers AI binding/i);
  assert.doesNotMatch(roadmap, /future production support-retention choice remains 30 days/i);
  assert.ok(releaseStatus.includes("Live Cloudflare control-plane audit — 2026-11-21 UTC"));
  assert.ok(releaseStatus.includes("c05f6add5f67b3c99363a19e797c40a19ed7f130"));
  assert.ok(releaseStatus.includes("104 commits after that source commit"));
  assert.ok(releaseStatus.includes("redact_query_string=false"));
  assert.ok(releaseStatus.includes("rows_written=0"));
  assert.ok(roadmap.includes("Current project and release checkpoint — 2026-12-12"));
  assert.ok(roadmap.includes("Audit baseline `main`: `f21aba5f542be04f4cb58e72451f39f2ab5e1be4`"));
  assert.ok(roadmap.includes("Current Gateway `index.js` differs; `hub-relay.js` and migration 0010 are absent"));
  assert.ok(roadmap.includes("This repository's `main` is unprotected"));

});

test("production release is manual, read-only by default and guarded by exact resource checks", () => {
  assert.match(releaseWorkflow, /workflow_dispatch/);
  assert.match(releaseWorkflow, /default: false/);
  assert.match(releaseWorkflow, /environment: cloudflare-production/);
  assert.match(releaseScript, /expected production D1 database/i);
  assert.match(releaseScript, /CF_ACCESS_AUD/);
  assert.match(releaseScript, /previousVersions/);
  assert.match(releaseScript, /Automatic rollback/);
  assert.match(releaseScript, /redact_query_string/);
  assert.match(releaseWorkflow, /enable_support_retention/);
  assert.match(releaseWorkflow, /ENABLE_SUPPORT_RETENTION:.*inputs\.enable_support_retention/);
  assert.match(releaseWorkflow, /SUPPORT_RETENTION_DAYS:.*inputs\.retention_days/);
  assert.match(releaseWorkflow, /default: "90"/);
  assert.match(releaseWorkflow, /enable_workers_ai/);
});

test("production retention cleanup is explicit opt-in and scheduled handler is tested", () => {
  assert.match(workerSource, /async function cleanupExpiredRecords/);
  assert.match(workerSource, /SUPPORT_RETENTION_DAYS/);
  assert.match(workerSource, /must be explicitly configured between 30 and 365/);
  assert.match(workerSource, /async scheduled/);
  assert.match(releaseScript, /enableSupportRetention/);
});

test("production admin entry links to the Access-protected Worker console", () => {
  assert.match(adminPage, /noindex,nofollow/);
  assert.match(adminPage, /workers\.dev\/admin/);
  assert.match(adminPage, /Cloudflare Access/);
  assert.doesNotMatch(adminPage, /support-admin\.js|\/v1\/admin\//);
});


test("preview assistant acceptance uses one bounded inference attempt and a longer browser deadline", () => {
  assert.match(previewSmokeWorkflow, /timeout-minutes: 7/);
  const smokeAssistantLine = previewSmokeWorkflow.split("\n").find(line =>
    line.includes("$BASE_URL/v1/assistant/chat")
  );
  assert.ok(smokeAssistantLine);
  assert.match(smokeAssistantLine, /--connect-timeout 10 --max-time 75/);
  assert.doesNotMatch(smokeAssistantLine, /--retry/);

  const releaseSmoke = previewReleaseWorkflow.slice(
    previewReleaseWorkflow.indexOf("Verify deployed preview routes and grounded AI"),
    previewReleaseWorkflow.indexOf("Roll back Preview traffic"),
  );
  assert.ok(releaseSmoke.length > 0, "post-deploy Preview acceptance must exercise SSE");
  assert.match(releaseSmoke, /\/v1\/assistant\/chat\/stream/);
  assert.match(releaseSmoke, /signal: AbortSignal\.timeout\(75000\)/);
  assert.match(releaseSmoke, /text\/event-stream/);
  assert.match(releaseSmoke, /eventName === "meta"/);
  assert.match(releaseSmoke, /eventName === "token"/);
  assert.match(releaseSmoke, /eventName === "done"/);
  assert.match(releaseSmoke, /payload\.request_id !== streamRequestId/);
  assert.match(previewReleaseWorkflow, /AbortSignal\.timeout/);
  assert.doesNotMatch(releaseSmoke, /retry/i);

  assert.match(supportClient, /ASSISTANT_REQUEST_TIMEOUT_MS = 80_000/);
});
