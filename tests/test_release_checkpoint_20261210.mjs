import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
const roadmap = await readFile(new URL("../docs/ROADMAP.md", import.meta.url), "utf8");
const release = await readFile(new URL("../docs/RELEASE_STATUS.md", import.meta.url), "utf8");

test("current docs point to the exact 2026-12-10 mainline", () => {
  assert.match(readme, /2026-12-10 release and migration status/);
  assert.match(roadmap, /1d62ffc6e1c98e1c76b32c656c34e6d4d961e662/);
  assert.match(release, /1d62ffc6e1c98e1c76b32c656c34e6d4d961e662/);
});

test("production status separates Worker runtime parity and D1 read-only migration evidence", () => {
  assert.match(release, /active version \*\*v15\*\*/);
  assert.match(release, /380aeeb3e61e65e172d178bf254669c95a805ab0/);
  assert.match(release, /byte-identical across the two references/);
  for (const migration of [
    "0001_workspace_tasks.sql",
    "0006_support_message_idempotency.sql",
    "0009_privacy_safe_analytics.sql",
  ]) assert.ok(release.includes(migration));
  assert.match(release, /Only SELECT queries were executed/);
});

test("release docs record observed Access and consent behavior without claiming a Worker deploy", () => {
  assert.match(release, /302 to the configured Cloudflare Access login URL/);
  assert.match(release, /400, `consent_required`/);
  assert.match(release, /no Worker upload\/deployment, D1 migration/);
  assert.match(release, /live HUB staging pairing/);
});
