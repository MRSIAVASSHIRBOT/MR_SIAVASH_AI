import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const contract = await readFile(new URL("../docs/backend/HUB_GATEWAY_CONTRACT.md", import.meta.url), "utf8");
const audit = await readFile(new URL("../docs/audits/AI_PLATFORM_GAP_AUDIT_2026-11-23.md", import.meta.url), "utf8");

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
