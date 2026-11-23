import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const api = await readFile(new URL("../docs/backend/openapi.yaml", import.meta.url), "utf8");
const worker = await readFile(new URL("../cloudflare/gateway/src/index.js", import.meta.url), "utf8");
const validator = await readFile(new URL("../scripts/validate-openapi.rb", import.meta.url), "utf8");
const provider = await readFile(new URL("../cloudflare/gateway/src/assistant-provider.js", import.meta.url), "utf8");

test("OpenAPI documents the real liveness and readiness endpoints, not a phantom health route", () => {
  assert.match(api, /^  \/health\/live:/m);
  assert.match(api, /^  \/health\/ready:/m);
  assert.doesNotMatch(api, /^  \/health:/m);
  assert.match(api, /operationId: getLiveness/);
  assert.match(api, /operationId: getReadiness/);
  assert.match(api, /required: \[status, service, dependencies, features, request_id\]/);
  assert.match(worker, /u\.pathname==="\/v1\/health\/live"/);
  assert.match(worker, /u\.pathname==="\/v1\/health\/ready"/);
});

test("assistant API contract matches the grounded Worker request and response envelopes", () => {
  assert.match(api, /^  \/assistant\/chat:/m);
  assert.match(api, /operationId: createAssistantChatResponse/);
  assert.match(api, /security: \[\]/);
  assert.match(api, /maxLength: 1200/);
  assert.match(api, /at most the latest six/);
  assert.match(api, /mode:\n\s+type: string\n\s+enum: \[ai_grounded, knowledge_fallback\]/);
  assert.match(api, /required: \[answer, sources, handoff, mode, request_id\]/);
  assert.match(worker, /p\.value\.message/);
  assert.match(worker, /slice\(-6\)/);
  assert.match(provider, /truncateUtf16\(text, 3000\)/);
});

test("OpenAPI documents the bounded SSE streaming endpoint separately from JSON chat", () => {
  assert.match(api, /^  \/assistant\/chat\/stream:/m);
  assert.match(api, /operationId: createAssistantChatStream/);
  assert.match(api, /text\/event-stream:/);
  assert.match(api, /UTF-8 SSE frames containing meta, token, error and done events/);
  assert.match(api, /caps\s+streamed text at 12,000 characters/);
  assert.match(validator, /path == "\/assistant\/chat\/stream"/);
});

test("Admin service-status endpoint is Access-protected and documents no secret values", () => {
  assert.match(api, /^  \/admin\/services:/m);
  assert.match(api, /operationId: getAdminServiceStatus/);
  assert.match(api, /Workers AI status means the binding exists/);
  assert.match(api, /enum: \[ready, unavailable, migration_required, configured, not_configured\]/);
  assert.match(validator, /path\.start_with\?\("\/admin\/"\)/);
  assert.match(worker, /path===\"\/v1\/admin\/services\"&&req\.method===\"GET\"/);
  const servicesPath = api.slice(api.indexOf("  /admin/services:"), api.indexOf("  /admin/audit-events:"));
  assert.match(servicesPath, /security:\n\s+- cloudflareAccess: \[\]/);
  assert.match(servicesPath, /retention_days:/);
});

test("OpenAPI Problem schema describes the exact safe Worker error envelope", () => {
  assert.match(api, /required: \[error, request_id\]/);
  assert.match(api, /required: \[code, message\]/);
  assert.match(api, /request_id:\n\s+type: string\n\s+format: uuid/);
  assert.match(worker, /const fail=\(code,message,id\)=>\(\{error:\{code,message\},request_id:id\}\)/);
});

test("assistant request size and rate-limit guidance are documented and implemented", () => {
  assert.match(api, /complete UTF-8 JSON body is limited to 12 KiB/);
  assert.match(api, /"413":\n\s+\$ref: "#\/components\/responses\/PayloadTooLarge"/);
  assert.match(api, /Retry-After:/);
  assert.match(api, /example: 60/);
  assert.match(worker, /async function body\(req,maxBytes=12288\)/);
  assert.match(worker, /size>maxBytes/);
  assert.match(worker, /status===429\)h\.set\("Retry-After","60"\)/);
});

test("the OpenAPI validator keeps assistant and health routes explicitly public and bounded", () => {
  assert.match(validator, /path == "\/assistant\/chat"/);
  assert.match(validator, /path\.start_with\?\("\/health\/"\)/);
  assert.match(validator, /assistant message must be bounded to 1200 characters/);
  assert.match(validator, /assistant endpoint must remain public and body-required/);
  assert.match(validator, /Problem must match the Worker error envelope/);
});
