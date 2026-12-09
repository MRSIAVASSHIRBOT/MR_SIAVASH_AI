import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(
  new URL("../.github/workflows/production-monitor.yml", import.meta.url),
  "utf8",
);
const probes = await readFile(
  new URL("./check-production-gateway-monitor.mjs", import.meta.url),
  "utf8",
);

test("production monitor runs on a bounded schedule and manual dispatch", () => {
  assert.match(workflow, /schedule:\s*\n\s*- cron: ["']\*\/15 \* \* \* \*["']/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /push:\s*\n\s*branches: \["main"\]/);
  assert.match(workflow, /pull_request:\s*\n\s*branches: \["main"\]/);
  assert.match(workflow, /timeout-minutes: 8/);
  assert.match(workflow, /permissions:\s*\n\s*contents: read/);
  assert.ok(workflow.includes("actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"));
  assert.match(workflow, /persist-credentials: false/);
});

test("production monitor checks Pages routes and the separate Gateway origin", () => {
  assert.match(workflow, /mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI/);
  assert.match(workflow, /mr-siavash-ai-gateway\.mrsiavashirbot\.workers\.dev/);
  for (const path of ["index.html", "identity.html", "learn.html", "projects.html", "knowledge.html", "content.html", "tools.html", "contact.html", "privacy.html"]) {
    assert.ok(workflow.includes(path), "monitor must check " + path);
  }
  for (const endpoint of ["/v1/health/live", "/v1/health/ready", "/v1/modules?limit=50", "/v1/content?limit=30"]) {
    assert.ok(workflow.includes(endpoint), "monitor must check " + endpoint);
  }
});

test("production monitor enforces public content, admin authorization and consent contracts", () => {
  assert.match(workflow, /item\.status !== 'published'/);
  assert.match(workflow, /Object\.hasOwn\(item, 'body'\)/);
  assert.match(workflow, /check-production-gateway-monitor\.mjs/);
  assert.match(probes, /admin_auth_required/);
  assert.match(probes, /consent_required/);
  assert.match(probes, /\/v1\/admin\/analytics\/daily/);
});

test("monitor is read-only and does not invoke AI, mutations, or destructive operations", () => {
  assert.doesNotMatch(workflow, /\/v1\/assistant\/chat/);
  assert.doesNotMatch(probes, /\/v1\/assistant\/chat/);
  assert.doesNotMatch(probes, /confirm_publish|DROP TABLE|DELETE FROM|wrangler deploy/i);
  assert.match(probes, /must not create a ticket/);
  assert.match(probes, /consent: false/);
});
