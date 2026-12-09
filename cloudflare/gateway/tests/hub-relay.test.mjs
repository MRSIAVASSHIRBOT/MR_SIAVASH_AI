import test from "node:test";
import assert from "node:assert/strict";
import {
  handleHubRelayAdmin,
  handleHubRelayConnector,
  handleHubRelayPublic,
} from "../src/hub-relay.js";

const SCOPE = "public_assistant:process";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CONNECTOR_ID = "22222222-2222-4222-8222-222222222222";
const ORIGIN = "https://app.example.test";
const ENVIRONMENT = "preview";
const encoder = new TextEncoder();
const digest = async value => {
  const raw = value instanceof Uint8Array ? value : encoder.encode(value);
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
    byte => byte.toString(16).padStart(2, "0")).join("");
};
const b64 = raw => {
  let binary = "";
  for (const byte of new Uint8Array(raw)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
};

class MemoryD1 {
  constructor() {
    this.challenges = new Map();
    this.connectors = new Map();
    this.nonces = new Set();
    this.requests = new Map();
    this.batches = new Map();
    this.rateCount = 0;
    this.audits = [];
  }
  prepare(sql) {
    const db = this;
    const statement = {
      params: [],
      bind(...params) { this.params = params; return this; },
      async first() { return db.first(sql, this.params); },
      async all() { return db.all(sql, this.params); },
      async run() { return db.run(sql, this.params); },
    };
    return statement;
  }
  async batch(statements) {
    const results = [];
    for (const statement of statements) results.push(await statement.run());
    return results;
  }
  async first(sql, p) {
    if (sql.includes("INSERT INTO api_rate_limits")) return { request_count: ++this.rateCount };
    if (sql.includes("SELECT status FROM hub_connectors")) {
      const row = this.connectors.get(p[0]);
      return row ? { status: row.status } : null;
    }
    if (sql.includes("SELECT challenge_hash,connector_id")) {
      const row = this.challenges.get(p[0]);
      return row ? { ...row } : null;
    }
    if (sql.includes("SELECT connector_id,environment,site_origin,public_key,status FROM hub_connectors")) {
      const row = this.connectors.get(p[0]);
      return row ? { ...row } : null;
    }
    if (sql.includes("SELECT connector_id FROM hub_connectors WHERE environment")) {
      const [environment, origin, seenAfter] = p;
      return [...this.connectors.values()].find(row =>
        row.environment === environment && row.site_origin === origin &&
        row.status === "active" && ["healthy", "degraded"].includes(row.health_state) &&
        row.last_seen_at > seenAfter) || null;
    }
    if (sql.includes("SELECT COUNT(*) AS count FROM hub_assistant_relay_requests")) {
      const [connectorId, after] = p;
      return { count: [...this.requests.values()].filter(row =>
        row.connector_id === connectorId && ["pending", "leased"].includes(row.status) &&
        row.request_expires_at > after).length };
    }
    if (sql.includes("SELECT batch_id,output_cursor,items_json,expires_at FROM hub_connector_pull_batches")) {
      return [...this.batches.values()].find(row =>
        row.connector_id === p[0] && row.input_cursor_hash === p[1]) || null;
    }
    if (sql.includes("SELECT request_id,message,public_context_json,request_expires_at,lease_until,status,lease_batch_id")) {
      const row = this.requests.get(p[0]);
      return row && row.connector_id === p[1] ? { ...row } : null;
    }
    if (sql.includes("SELECT status,lease_token_hash,lease_until,completion_digest,request_expires_at")) {
      const row = this.requests.get(p[0]);
      return row && row.connector_id === p[1] ? { ...row } : null;
    }
    if (sql.includes("SELECT status,response_text,response_sources_json,poll_credential_hash")) {
      const row = this.requests.get(p[0]);
      return row ? { ...row } : null;
    }
    if (sql.includes("SELECT connector_id,environment,site_origin,scopes_json")) {
      const row = this.connectors.get(p[0]);
      return row ? { ...row } : null;
    }
    throw new Error("Unexpected first SQL: " + sql);
  }
  async all(sql, p) {
    if (sql.includes("SELECT request_id,created_at,request_expires_at FROM hub_assistant_relay_requests")) {
      const [connectorId, expiresAfter, leaseAfter, createdAfter, createdEqual, requestAfter, limit] =
        p.length === 7 ? p : [p[0], p[1], p[2], null, null, null, p[3]];
      return {
        results: [...this.requests.values()]
          .filter(row => row.connector_id === connectorId && row.request_expires_at > expiresAfter &&
            (row.status === "pending" || (row.status === "leased" && row.lease_until <= leaseAfter)) &&
            (createdAfter === null || row.created_at > createdAfter ||
              (row.created_at === createdEqual && row.request_id > requestAfter)) &&
            row.attempt_count < 3)
          .sort((a, b) => a.created_at - b.created_at || a.request_id.localeCompare(b.request_id))
          .slice(0, limit)
          .map(({ request_id, created_at, request_expires_at, attempt_count }) =>
            ({ request_id, created_at, request_expires_at, attempt_count })),
      };
    }
    if (sql.includes("SELECT connector_id,environment,site_origin,scopes_json")) {
      return { results: [...this.connectors.values()].map(row => ({ ...row })) };
    }
    throw new Error("Unexpected all SQL: " + sql);
  }
  async run(sql, p) {
    if (sql.includes("INSERT INTO hub_connector_audit_events")) {
      const [event_id, event_type, connector_id, environment, request_id,
        route_template, outcome, status_code, elapsed_ms, created_at] = p;
      this.audits.push({ event_id, event_type, connector_id, environment,
        request_id, route_template, outcome, status_code, elapsed_ms, created_at });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("DELETE FROM hub_connector_nonces")) {
      for (const [key, row] of this.nonces.entries()) if (row.expires_at <= p[0]) this.nonces.delete(key);
      return { meta: { changes: 0 } };
    }
    if (sql.includes("DELETE FROM hub_connector_challenges")) return { meta: { changes: 0 } };
    if (sql.includes("DELETE FROM hub_connector_pull_batches")) return { meta: { changes: 0 } };
    if (sql.includes("DELETE FROM hub_assistant_relay_requests")) return { meta: { changes: 0 } };
    if (sql.includes("INSERT INTO hub_connector_challenges")) {
      const [challenge_id, challenge_hash, connector_id, environment, site_origin,
        requested_scopes_json, created_by, created_at, expires_at] = p;
      this.challenges.set(challenge_id, {
        challenge_hash, connector_id, environment, site_origin, requested_scopes_json,
        created_by, created_at, expires_at, used_at: null,
      });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_connector_challenges SET used_at")) {
      const [usedAt, challengeId, expiresBefore] = p, row = this.challenges.get(challengeId);
      if (!row || row.used_at !== null || row.expires_at <= expiresBefore) return { meta: { changes: 0 } };
      row.used_at = usedAt;
      return { meta: { changes: 1 } };
    }
    if (sql.includes("INSERT INTO hub_connectors")) {
      const [connector_id, challenge_id, environment, site_origin, public_key, scopes_json,
        protocol_version, connector_version, health_state, created_at, last_seen_at] = p;
      if (this.connectors.has(connector_id)) throw new Error("duplicate connector");
      this.connectors.set(connector_id, {
        connector_id, challenge_id, environment, site_origin, public_key, scopes_json,
        protocol_version, connector_version, health_state, status: "active",
        created_at, last_seen_at, revoked_at: null,
      });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("INSERT INTO hub_connector_nonces")) {
      const [connector_id, nonce_hash, used_at, expires_at] = p;
      const key = connector_id + ":" + nonce_hash;
      if (this.nonces.has(key)) return { meta: { changes: 0 } };
      this.nonces.add(key);
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_connectors SET protocol_version")) {
      const [protocol_version, connector_version, health_state, last_seen_at, connector_id] = p;
      const row = this.connectors.get(connector_id);
      if (!row || row.status !== "active") return { meta: { changes: 0 } };
      Object.assign(row, { protocol_version, connector_version, health_state, last_seen_at });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_assistant_relay_requests SET status='expired'")) {
      const [connectorId, expiry] = p;
      let changes = 0;
      for (const row of this.requests.values()) {
        if (row.connector_id === connectorId && row.request_expires_at <= expiry &&
            ["pending", "leased"].includes(row.status)) {
          Object.assign(row, { status: "expired", lease_until: null, lease_token_hash: null });
          changes++;
        }
      }
      return { meta: { changes } };
    }
    if (sql.includes("UPDATE hub_assistant_relay_requests SET status='failed'")) {
      const [connectorId, leaseExpired] = p;
      let changes = 0;
      for (const row of this.requests.values()) {
        if (row.connector_id === connectorId && row.status === "leased" &&
            row.lease_until <= leaseExpired && row.attempt_count >= 3) {
          Object.assign(row, { status: "failed", lease_until: null, lease_token_hash: null });
          changes++;
        }
      }
      return { meta: { changes } };
    }
    if (sql.includes("INSERT INTO hub_assistant_relay_requests")) {
      const [request_id, connector_id, environment, site_origin, message,
        public_context_json, poll_credential_hash, poll_credential_expires_at,
        request_expires_at, created_at, purge_after] = p;
      this.requests.set(request_id, {
        request_id, connector_id, environment, site_origin, message, public_context_json,
        poll_credential_hash, poll_credential_expires_at, status: "pending",
        request_expires_at, lease_batch_id: null, lease_token_hash: null, lease_until: null,
        attempt_count: 0, response_text: null, response_sources_json: null,
        completion_digest: null, created_at, completed_at: null, purge_after,
      });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_assistant_relay_requests SET status='leased'")) {
      const [batchId, leaseTokenHash, leaseUntil, requestId, connectorId, nowAt] = p;
      const row = this.requests.get(requestId);
      if (!row || row.connector_id !== connectorId ||
          !(row.status === "pending" || (row.status === "leased" && row.lease_until <= nowAt)) ||
          row.attempt_count >= 3) return { meta: { changes: 0 } };
      Object.assign(row, {
        status: "leased", lease_batch_id: batchId, lease_token_hash: leaseTokenHash,
        lease_until: leaseUntil, attempt_count: row.attempt_count + 1,
      });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("INSERT INTO hub_connector_pull_batches")) {
      const [batch_id, connector_id, input_cursor_hash, output_cursor, items_json, created_at, expires_at] = p;
      const key = connector_id + ":" + input_cursor_hash;
      this.batches.set(key, { batch_id, connector_id, input_cursor_hash, output_cursor, items_json, created_at, expires_at });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_assistant_relay_requests SET poll_credential_hash=NULL")) {
      const [requestId, expectedHash, expiresAfter] = p;
      const row = this.requests.get(requestId);
      if (!row || row.poll_credential_hash !== expectedHash ||
          row.poll_credential_expires_at <= expiresAfter) return { meta: { changes: 0 } };
      row.poll_credential_hash = null;
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_assistant_relay_requests SET status='completed'")) {
      const [response_text, response_sources_json, completion_digest, completed_at,
        requestId, connectorId, leaseTokenHash, leaseAfter] = p;
      const row = this.requests.get(requestId);
      if (!row || row.connector_id !== connectorId || row.status !== "leased" ||
          row.lease_token_hash !== leaseTokenHash || row.lease_until <= leaseAfter) return { meta: { changes: 0 } };
      Object.assign(row, { status: "completed", response_text, response_sources_json,
        completion_digest, completed_at });
      return { meta: { changes: 1 } };
    }
    if (sql.includes("UPDATE hub_connectors SET status='revoked'")) {
      const [revokedAt, connectorId] = p, row = this.connectors.get(connectorId);
      if (!row || row.status !== "active") return { meta: { changes: 0 } };
      Object.assign(row, { status: "revoked", health_state: "offline", revoked_at: revokedAt });
      return { meta: { changes: 1 } };
    }
    throw new Error("Unexpected run SQL: " + sql);
  }
}

const env = db => ({
  DB: db,
  ALLOWED_ORIGINS: ORIGIN,
  HUB_RELAY_ENABLED: "true",
  HUB_RELAY_ENVIRONMENT: ENVIRONMENT,
  HUB_RELAY_TOKEN_SECRET: "test-relay-secret-with-at-least-thirty-two-characters",
});

async function signedRequest(key, method, path, body = "") {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = b64(crypto.getRandomValues(new Uint8Array(24)));
  const bodyHash = await digest(body);
  const message = timestamp + "\n" + nonce + "\n" + method + "\n" + path + "\n" + bodyHash;
  const signature = b64(await crypto.subtle.sign("Ed25519", key, encoder.encode(message)));
  return new Request("https://gateway.example.test" + path, {
    method,
    headers: {
      "X-Hub-Connector-Id": CONNECTOR_ID,
      "X-Hub-Connector-Timestamp": timestamp,
      "X-Hub-Connector-Nonce": nonce,
      "X-Hub-Connector-Signature": signature,
      ...(body ? { "content-type": "application/json" } : {}),
    },
    ...(body ? { body } : {}),
  });
}

test("owner-approved Ed25519 pairing, signed public relay, lease completion and scoped poll work end to end", async () => {
  const db = new MemoryD1();
  const bindings = env(db);
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const publicKey = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const created = await handleHubRelayAdmin(
    new Request("https://gateway.example.test/v1/admin/hub-connectors/challenges", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        connector_id: CONNECTOR_ID,
        site_origin: ORIGIN,
        requested_scopes: [SCOPE],
      }),
    }),
    bindings,
    "trace-admin-challenge",
    { email: "owner@example.test" },
    "/v1/admin/hub-connectors/challenges",
  );
  assert.equal(created.status, 201);
  const challenge = await created.json();
  assert.equal(challenge.connector_id, CONNECTOR_ID);
  assert.equal(challenge.expires_at - Math.floor(Date.now() / 1000), 300);

  const proofMessage = [
    challenge.challenge_id, ENVIRONMENT, ORIGIN, CONNECTOR_ID, SCOPE,
  ].join("\n");
  const proofSignature = b64(await crypto.subtle.sign("Ed25519", pair.privateKey, encoder.encode(proofMessage)));
  const exchangeBody = JSON.stringify({
    challenge_id: challenge.challenge_id,
    challenge: challenge.challenge,
    connector_id: CONNECTOR_ID,
    environment: ENVIRONMENT,
    site_origin: ORIGIN,
    requested_scopes: [SCOPE],
    public_key: b64(publicKey),
    proof_signature: proofSignature,
    protocol_version: "1",
    connector_version: "0.1.0",
  });
  const exchanged = await handleHubRelayConnector(
    new Request("https://gateway.example.test/v1/hub-connectors/exchange", {
      method: "POST", headers: { "content-type": "application/json" }, body: exchangeBody,
    }),
    bindings, "trace-exchange", "/v1/hub-connectors/exchange",
  );
  assert.equal(exchanged.status, 201);
  assert.deepEqual((await exchanged.json()).scopes, [SCOPE]);

  const heartbeatBody = JSON.stringify({
    protocol_version: "1", connector_version: "0.1.0", health_state: "healthy",
  });
  const heartbeatRequest = await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/heartbeat", heartbeatBody);
  const heartbeat = await handleHubRelayConnector(heartbeatRequest, bindings, "trace-heartbeat", "/v1/hub-connectors/heartbeat");
  assert.equal(heartbeat.status, 200);
  assert.equal(db.connectors.get(CONNECTOR_ID).health_state, "healthy");

  const relayRequest = await handleHubRelayPublic(
    new Request("https://gateway.example.test/v1/assistant/relay", {
      method: "POST",
      headers: { "content-type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({
        message: "What is the public project roadmap?",
        consent: { public_query_processing: true },
        public_context: ["Public website roadmap page"],
      }),
    }),
    bindings, "trace-public-relay", "/v1/assistant/relay",
  );
  assert.equal(relayRequest.status, 202);
  const accepted = await relayRequest.json();
  assert.match(accepted.request_id, UUID);
  assert.equal(accepted.trace_id, "trace-public-relay");
  assert.equal(accepted.poll_credential.length, 43);
  const stored = db.requests.get(accepted.request_id);
  assert.equal(stored.poll_credential_hash, await digest(accepted.poll_credential));
  assert.equal(stored.poll_credential_hash.includes(accepted.poll_credential), false);

  const pullBody = JSON.stringify({ cursor: null, limit: 5 });
  const pullRequest = await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/requests/pull", pullBody);
  const pulledResponse = await handleHubRelayConnector(pullRequest, bindings, "trace-pull", "/v1/hub-connectors/requests/pull");
  assert.equal(pulledResponse.status, 200);
  const pulled = await pulledResponse.json();
  assert.equal(pulled.items.length, 1);
  const item = pulled.items[0];
  assert.equal(item.request_id, accepted.request_id);
  assert.equal(item.classification, "public_untrusted_input");
  assert.deepEqual(item.consent, { public_query_processing: true });
  for (const forbidden of ["owner_id", "telegram_user_id", "memory", "private_context", "task_id", "tool_name", "tool_arguments", "credentials", "conversation_history"]) {
    assert.equal(Object.hasOwn(item, forbidden), false);
  }
  const retriedPull = await handleHubRelayConnector(
    await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/requests/pull", pullBody),
    bindings, "trace-pull-retry", "/v1/hub-connectors/requests/pull",
  );
  const retried = await retriedPull.json();
  assert.equal(retried.items[0].lease_token, item.lease_token);

  const completionBody = JSON.stringify({
    request_id: accepted.request_id,
    lease_token: item.lease_token,
    response_text: "The public roadmap is available on the website.",
    sources: [{ title: "Public roadmap", url: "https://app.example.test/roadmap", public_source_id: "roadmap" }],
  });
  const complete = await handleHubRelayConnector(
    await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/requests/" + accepted.request_id + "/complete", completionBody),
    bindings, "trace-complete", "/v1/hub-connectors/requests/" + accepted.request_id + "/complete",
  );
  assert.equal(complete.status, 200);
  assert.equal((await complete.json()).replayed, false);

  const completedPullRetry = await handleHubRelayConnector(
    await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/requests/pull", pullBody),
    bindings, "trace-pull-after-complete", "/v1/hub-connectors/requests/pull",
  );
  assert.deepEqual((await completedPullRetry.json()).items, []);

  const replay = await handleHubRelayConnector(
    await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/requests/" + accepted.request_id + "/complete", completionBody),
    bindings, "trace-complete-retry", "/v1/hub-connectors/requests/" + accepted.request_id + "/complete",
  );
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).replayed, true);

  const poll = await handleHubRelayPublic(
    new Request("https://gateway.example.test/v1/assistant/relay/" + accepted.request_id, {
      headers: { Origin: ORIGIN, "X-Relay-Poll-Credential": accepted.poll_credential },
    }),
    bindings, "trace-poll", "/v1/assistant/relay/" + accepted.request_id,
  );
  assert.equal(poll.status, 200);
  const result = await poll.json();
  assert.equal(result.status, "completed");
  assert.equal(result.request_id, accepted.request_id);
  assert.equal(result.response_text, "The public roadmap is available on the website.");
  assert.equal(db.requests.get(accepted.request_id).poll_credential_hash, null);
  const pollReplay = await handleHubRelayPublic(
    new Request("https://gateway.example.test/v1/assistant/relay/" + accepted.request_id, {
      headers: { Origin: ORIGIN, "X-Relay-Poll-Credential": accepted.poll_credential },
    }),
    bindings, "trace-poll-replay", "/v1/assistant/relay/" + accepted.request_id,
  );
  assert.equal(pollReplay.status, 404);
  assert.equal((await pollReplay.json()).error.code, "relay_request_not_found");
  assert.deepEqual(db.audits.map(event => event.event_type), [
    "hub_connector.challenge_created",
    "hub_connector.paired",
    "hub_connector.heartbeat",
    "hub_connector.request_completed",
  ]);
  for (const event of db.audits) {
    assert.equal(Object.hasOwn(event, "message"), false);
    assert.equal(Object.hasOwn(event, "response_text"), false);
    assert.equal(Object.hasOwn(event, "poll_credential"), false);
    assert.equal(Object.hasOwn(event, "lease_token"), false);
  }
});

test("public relay requires the exact origin, explicit consent and only public request fields", async () => {
  const bindings = env(new MemoryD1());
  const make = value => new Request("https://gateway.example.test/v1/assistant/relay", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: ORIGIN },
    body: JSON.stringify(value),
  });
  const noConsent = await handleHubRelayPublic(make({ message: "Hello" }), bindings, "trace-no-consent", "/v1/assistant/relay");
  assert.equal(noConsent.status, 400);
  assert.equal((await noConsent.json()).error.code, "consent_required");

  const privateData = await handleHubRelayPublic(make({
    message: "Hello",
    consent: { public_query_processing: true },
    owner_id: "owner-1",
  }), bindings, "trace-private-data", "/v1/assistant/relay");
  assert.equal(privateData.status, 400);

  const wrongOrigin = await handleHubRelayPublic(new Request("https://gateway.example.test/v1/assistant/relay", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: "https://attacker.example" },
    body: JSON.stringify({ message: "Hello", consent: { public_query_processing: true } }),
  }), bindings, "trace-wrong-origin", "/v1/assistant/relay");
  assert.equal(wrongOrigin.status, 403);

  const oversized = await handleHubRelayPublic(new Request("https://gateway.example.test/v1/assistant/relay", {
    method: "POST",
    headers: { "content-type": "application/json", Origin: ORIGIN },
    body: JSON.stringify({ message: "x".repeat(13000), consent: { public_query_processing: true } }),
  }), bindings, "trace-oversized", "/v1/assistant/relay");
  assert.equal(oversized.status, 413);
});

test("pairing challenges are single use and connector signatures reject a replayed nonce", async () => {
  const db = new MemoryD1(), bindings = env(db);
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pub = b64(await crypto.subtle.exportKey("raw", pair.publicKey));
  const create = await handleHubRelayAdmin(
    new Request("https://gateway.example.test/v1/admin/hub-connectors/challenges", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ connector_id: CONNECTOR_ID, site_origin: ORIGIN, requested_scopes: [SCOPE] }),
    }),
    bindings, "trace-challenge", { email: "owner@example.test" }, "/v1/admin/hub-connectors/challenges",
  );
  const challenge = await create.json();
  const message = [challenge.challenge_id, ENVIRONMENT, ORIGIN, CONNECTOR_ID, SCOPE].join("\n");
  const sig = b64(await crypto.subtle.sign("Ed25519", pair.privateKey, encoder.encode(message)));
  const body = JSON.stringify({
    challenge_id: challenge.challenge_id, challenge: challenge.challenge, connector_id: CONNECTOR_ID,
    environment: ENVIRONMENT, site_origin: ORIGIN, requested_scopes: [SCOPE],
    public_key: pub, proof_signature: sig, protocol_version: "1", connector_version: "0.1",
  });
  const exchange = await handleHubRelayConnector(new Request("https://gateway.example.test/v1/hub-connectors/exchange", {
    method: "POST", headers: { "content-type": "application/json" }, body,
  }), bindings, "trace-exchange", "/v1/hub-connectors/exchange");
  assert.equal(exchange.status, 201);

  const replayChallenge = await handleHubRelayConnector(new Request("https://gateway.example.test/v1/hub-connectors/exchange", {
    method: "POST", headers: { "content-type": "application/json" }, body,
  }), bindings, "trace-exchange-replay", "/v1/hub-connectors/exchange");
  assert.equal(replayChallenge.status, 401);

  const heartbeatBody = JSON.stringify({ protocol_version: "1", connector_version: "0.1", health_state: "healthy" });
  const signed = await signedRequest(pair.privateKey, "POST", "/v1/hub-connectors/heartbeat", heartbeatBody);
  const first = await handleHubRelayConnector(signed, bindings, "trace-first", "/v1/hub-connectors/heartbeat");
  assert.equal(first.status, 200);
  const headers = signed.headers;
  const secondRequest = new Request("https://gateway.example.test/v1/hub-connectors/heartbeat", {
    method: "POST", headers, body: heartbeatBody,
  });
  const second = await handleHubRelayConnector(secondRequest, bindings, "trace-second", "/v1/hub-connectors/heartbeat");
  assert.equal(second.status, 409);
  assert.equal((await second.json()).error.code, "connector_nonce_replayed");
});
