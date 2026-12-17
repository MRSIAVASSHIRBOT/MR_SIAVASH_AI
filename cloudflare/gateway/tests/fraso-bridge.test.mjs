import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import worker from "../src/index.js";

const ISSUER = "https://preview-team.cloudflareaccess.com";
const AUDIENCE = "preview-aud";
const BRIDGE_URL = "https://mr-siavash-el-ir-bot.mrsiavashirbot.workers.dev/external/fraso/drafts";
const SECRET = "bridge-test-secret-".padEnd(64, "x");
const POST_ID = "123e4567-e89b-42d3-a456-426614174000";

function makeAccessFixture({ requestCount = 1 } = {}) {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "fraso-test-key", alg: "RS256", use: "sig" };
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "fraso-test-key" })).toString("base64url");
  const claims = {
    iss: ISSUER,
    aud: [AUDIENCE],
    exp: now + 300,
    nbf: now - 30,
    email: "admin@example.test"
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signingInput = header + "." + payload;
  const jwt = signingInput + "." + sign("RSA-SHA256", Buffer.from(signingInput), privateKey).toString("base64url");
  const DB = {
    prepare(sql) {
      if (!sql.startsWith("INSERT INTO api_rate_limits(")) throw new Error("unexpected SQL: " + sql);
      return {
        bind() {
          return { first: async () => ({ request_count: requestCount }) };
        }
      };
    }
  };
  return {
    jwt,
    jwk,
    env: {
      CF_ACCESS_TEAM_DOMAIN: "preview-team.cloudflareaccess.com",
      CF_ACCESS_AUD: AUDIENCE,
      ADMIN_EMAILS: "admin@example.test",
      FRASO_ADMIN_EMAILS: "admin@example.test",
      ALLOWED_ORIGINS: "https://mrsiavasshirbot.github.io",
      DB,
      ELAI_FRASO_BRIDGE_SECRET: SECRET
    }
  };
}

function request(path, { method = "GET", jwt, body, origin } = {}) {
  const headers = {};
  if (jwt) headers["Cf-Access-Jwt-Assertion"] = jwt;
  if (origin) headers.Origin = origin;
  else if (method !== "GET") headers.Origin = "https://gateway.example.test";
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request("https://gateway.example.test" + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

function installFetch(jwk, bridgeHandler) {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, options = {}) => {
    const url = String(input);
    if (url === ISSUER + "/cdn-cgi/access/certs") {
      return new Response(JSON.stringify({ keys: [jwk] }), { headers: { "Content-Type": "application/json" } });
    }
    return bridgeHandler(url, options);
  };
  return () => { globalThis.fetch = original; };
}

test("Fraso admin APIs reject requests without Cloudflare Access identity", async () => {
  let externalCalls = 0;
  const response = await worker.fetch(request("/v1/admin/fraso/status"), {
    DB: { prepare() { throw new Error("unauthenticated requests must not access D1"); } }
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, "admin_auth_required");
  assert.equal(externalCalls, 0);
});

test("Fraso requires a dedicated owner email allowlist in addition to general admin access", async () => {
  const fixture = makeAccessFixture();
  const restore = installFetch(fixture.jwk, async () => {
    throw new Error("an unapproved admin must not contact EL_AI");
  });
  try {
    const env = { ...fixture.env, FRASO_ADMIN_EMAILS: "owner@example.test" };
    const response = await worker.fetch(request("/v1/admin/fraso/status", { jwt: fixture.jwt }), env);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "fraso_owner_access_required");
  } finally {
    restore();
  }
});

test("Fraso status reports an unconfigured bridge without exposing secret material", async () => {
  const fixture = makeAccessFixture();
  const restore = installFetch(fixture.jwk, async () => {
    throw new Error("unconfigured status must not call EL_AI");
  });
  try {
    const env = { ...fixture.env };
    delete env.ELAI_FRASO_BRIDGE_SECRET;
    const response = await worker.fetch(request("/v1/admin/fraso/status", { jwt: fixture.jwt, origin: "https://mrsiavasshirbot.github.io" }), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    const data = await response.json();
    assert.equal(data.bridge_configured, false);
    assert.equal(data.publish_requires_telegram_confirmation, true);
    assert.equal(data.direct_publish, false);
    assert.equal(JSON.stringify(data).includes(SECRET), false);
  } finally {
    restore();
  }
});

test("Fraso draft writes reject cross-origin requests before contacting EL_AI", async () => {
  const fixture = makeAccessFixture();
  let bridgeCalls = 0;
  const restore = installFetch(fixture.jwk, async () => {
    bridgeCalls += 1;
    throw new Error("cross-origin writes must not reach EL_AI");
  });
  try {
    const response = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, origin: "https://attacker.example",
      body: { text: "متن آزمایشی" }
    }), fixture.env);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "same_origin_required");
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(bridgeCalls, 0);
  } finally {
    restore();
  }
});

test("Fraso draft creation and status reads use only the server-side EL_AI bridge", async () => {
  const fixture = makeAccessFixture();
  const calls = [];
  const logs = [];
  const originalInfo = console.info;
  console.info = value => logs.push(String(value));
  const restore = installFetch(fixture.jwk, async (url, options) => {
    calls.push({ url, options });
    assert.equal(url, BRIDGE_URL + (options.method === "GET" ? "/" + POST_ID : ""));
    assert.equal(options.headers["X-ELAI-Bridge-Key"], SECRET);
    if (options.method === "POST") {
      assert.deepEqual(JSON.parse(options.body), { text: "متن آزمایشی فراسو" });
      return new Response(JSON.stringify({
        ok: true, status: "post_draft_created", post_id: POST_ID, confirmation: "telegram_owner"
      }), { status: 201, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({
      ok: true, status: "pending", expiresAt: 1800000000, publishedAt: null, telegramMessageId: null
    }), { headers: { "Content-Type": "application/json" } });
  });
  try {
    const created = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, body: { text: "متن آزمایشی فراسو" }
    }), fixture.env);
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), {
      ok: true, status: "post_draft_created", post_id: POST_ID,
      confirmation: "telegram_owner",
      request_id: created.headers.get("x-request-id")
    });

    const status = await worker.fetch(request("/v1/admin/fraso/drafts/" + POST_ID, { jwt: fixture.jwt }), fixture.env);
    assert.equal(status.status, 200);
    const statusBody = await status.json();
    assert.equal(statusBody.status, "pending");
    assert.equal(statusBody.expiresAt, 1800000000);
    assert.equal(statusBody.direct_publish, undefined);
    assert.equal(calls.length, 2);
    assert.ok(calls.every(call => call.options.redirect === "error"));
    assert.ok(calls.every(call => call.options.signal instanceof AbortSignal));
    assert.equal(logs.join("\n").includes("متن آزمایشی فراسو"), false);
    assert.equal(logs.join("\n").includes(SECRET), false);
  } finally {
    console.info = originalInfo;
    restore();
  }
});

test("Fraso bridge accepts a maximum-length multibyte UTF-8 post", async () => {
  const fixture = makeAccessFixture();
  const postText = "文".repeat(3800);
  let forwarded = false;
  const restore = installFetch(fixture.jwk, async (_url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.text.length, 3800);
    assert.equal(Buffer.byteLength(body.text, "utf8"), 11400);
    forwarded = true;
    return new Response(JSON.stringify({
      ok: true, status: "post_draft_created", post_id: POST_ID, confirmation: "telegram_owner"
    }), { status: 201, headers: { "Content-Type": "application/json" } });
  });
  try {
    const response = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, body: { text: postText }
    }), fixture.env);
    assert.equal(response.status, 201);
    assert.equal(forwarded, true);
  } finally {
    restore();
  }
});

test("Fraso bridge fails closed when upstream is unavailable and sanitizes its response", async () => {
  const fixture = makeAccessFixture();
  const restore = installFetch(fixture.jwk, async () => new Response(
    JSON.stringify({ error: "upstream internal detail", secret: SECRET }),
    { status: 503, headers: { "Content-Type": "application/json" } }
  ));
  try {
    const response = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, body: { text: "متن معتبر" }
    }), fixture.env);
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.error.code, "fraso_bridge_unavailable");
    assert.equal(JSON.stringify(body).includes(SECRET), false);
    assert.equal(JSON.stringify(body).includes("upstream internal detail"), false);
  } finally {
    restore();
  }
});

test("Fraso bridge validates payload shape and applies a bounded create rate limit", async () => {
  const fixture = makeAccessFixture({ requestCount: 6 });
  const restore = installFetch(fixture.jwk, async () => {
    throw new Error("invalid or rate-limited requests must not reach EL_AI");
  });
  try {
    const invalid = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, body: { text: "محتوا", extra: true }
    }), fixture.env);
    assert.equal(invalid.status, 400);

    const limited = await worker.fetch(request("/v1/admin/fraso/drafts", {
      method: "POST", jwt: fixture.jwt, body: { text: "متن معتبر" }
    }), fixture.env);
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("retry-after"), "60");
  } finally {
    restore();
  }
});

test("Fraso bridge validates draft identifiers before making upstream requests", async () => {
  const fixture = makeAccessFixture();
  const restore = installFetch(fixture.jwk, async () => {
    throw new Error("invalid draft ids must not reach EL_AI");
  });
  try {
    const response = await worker.fetch(request("/v1/admin/fraso/drafts/00000000-0000-0000-0000-000000000000", {
      jwt: fixture.jwt
    }), fixture.env);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "invalid_post_id");
  } finally {
    restore();
  }
});
