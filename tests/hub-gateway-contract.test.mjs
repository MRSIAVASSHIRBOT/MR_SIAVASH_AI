import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const contract = await readFile(new URL("../docs/backend/HUB_GATEWAY_CONTRACT.md", import.meta.url), "utf8");
const audit = await readFile(new URL("../docs/audits/AI_PLATFORM_GAP_AUDIT_2026-11-23.md", import.meta.url), "utf8");
const gatewayBoundary = await readFile(new URL("../cloudflare/gateway/HYBRID_CONTRACT_V1.md", import.meta.url), "utf8");

test("Hub pairing contract distinguishes public Gateway from private Hub authority", () => {
  assert.match(contract, /design contract \/ gap assessment/i);
  assert.match(contract, /A live private Gateway-to-Hub connection/i);
  assert.match(contract, /private Gateway-to-Hub pairing remain unimplemented/i);
  assert.match(contract, /POST \/v1\/assistant\/chat\/stream/);
  assert.match(contract, /This public SSE route is not a Hub stream/i);
  assert.match(contract, /owner identity, private memory\/knowledge, files, tasks, agent planning, tool policy, approvals and execution audit/i);
  assert.match(contract, /browser-provided user ID.*never proof/i);
});

test("future Hub pairing is owner-initiated, scoped, revocable and outbound from the Hub", () => {
  assert.match(contract, /owner-initiated pairing/i);
  assert.match(contract, /short-lived, single-use challenge/i);
  assert.match(contract, /revocable credential/i);
  assert.match(contract, /Hub-side connector must initiate outbound communication/i);
  assert.match(contract, /Do not expose port 8000/i);
});

test("private agent execution remains disabled until the required security gates exist", () => {
  assert.match(contract, /Agent action requests: disabled until owner identity/i);
  assert.match(contract, /fail closed/i);
  assert.match(audit, /Hub pairing.*Not implemented/i);
  assert.match(audit, /consumer account\/session system.*Not implemented/i);
});

test("A7 Website Hub relay remains proposed, outbound-only and public-query-only", () => {
  assert.match(contract, /Proposed Website Gateway relay v1 \(not implemented\)/i);
  assert.match(contract, /contracts\/hybrid\/website-gateway\/v1\/manifest\.json/);
  assert.match(contract, /the sole initial scope is `public_assistant:process`/i);
  assert.match(contract, /private key remains in Hub's protected local key store/i);
  assert.match(contract, /Gateway never connects to loopback, port 8000, or any private address/i);
  assert.match(contract, /must not send owner IDs, Telegram IDs, private conversation history, memory/i);
  assert.match(contract, /Gateway generates `request_id` and `expires_at`/i);
  assert.match(contract, /X-Relay-Poll-Credential.*header/i);
  assert.match(contract, /never placed in a URL, query string or cookie/i);
  assert.match(contract, /Gateway stores only its hash/i);
  assert.match(contract, /409 lease_not_valid/i);
  assert.match(contract, /A7 remains \*\*not implemented\*\*/i);

  assert.match(gatewayBoundary, /proposed contract.*Hub-initiated, outbound-only relay/i);
  assert.match(gatewayBoundary, /X-Relay-Poll-Credential.*header/i);
  assert.match(gatewayBoundary, /stored only as hashes/i);
  assert.match(gatewayBoundary, /does \*\*not\*\* change the public Gateway authority boundary/i);
  assert.match(gatewayBoundary, /private memory, tasks, files, tool execution, device actions and approval bypass remain forbidden/i);
  assert.match(gatewayBoundary, /no browser-held Hub credential, shared database, tunnel, migration, secret, or deployment/i);
});

