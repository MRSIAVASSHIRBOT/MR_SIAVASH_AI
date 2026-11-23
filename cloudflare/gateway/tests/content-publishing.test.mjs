import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import worker from "../cloudflare/gateway/src/index.js";

const request = (path, options = {}) => new Request("https://gateway.example.test" + path, options);
const database = () => {
  const entries = new Map();
  const revisions = [];
  const audit = [];

  function prepared(sql) {
    let values = [];
    return {
      sql,
      get values() { return values; },
      bind(...args) { values = args; return this; },
      async first() {
        if (sql.startsWith("INSERT INTO api_rate_limits")) return { request_count: 1 };
        if (sql === "SELECT id FROM content_entries WHERE slug=?") {
          return [...entries.values()].find(row => row.slug === values[0]) || null;
        }
        if (sql.includes("FROM content_entries WHERE slug=?")) {
          const row = [...entries.values()].find(item => item.slug === values[0]);
          return row?.status === "published" ? row : null;
        }
        if (sql.includes("FROM content_entries WHERE id=?")) return entries.get(values[0]) || null;
        return null;
      },
      async all() {
        if (sql.includes("FROM content_revisions")) {
          return { results: revisions.filter(row => row.content_id === values[0]).slice(0, values.at(-1) || 50) };
        }
        if (sql.includes("FROM admin_content_audit_events")) {
          return { results: audit.slice(-1 * (values[0] || 50)).reverse() };
        }
        if (sql.includes("FROM content_entries")) {
          let rows = [...entries.values()];
          if (sql.includes("status='published'")) rows = rows.filter(row => row.status === "published");
          if (sql.includes("content_type=?")) rows = rows.filter(row => row.content_type === values[0]);
          return { results: rows.slice(0, values.at(-1) || 50) };
        }
        return { results: [] };
      }
    };
  }

  return {
    entries,
    revisions,
    audit,
    prepare: prepared,
    async batch(statements) {
      for (const statement of statements) {
        const { sql, values } = statement;
        if (sql.startsWith("INSERT INTO content_entries")) {
          const row = {
            id: values[0], slug: values[1], content_type: values[2], status: "draft",
            title: values[3], summary: values[4], body: values[5], tags_json: values[6],
            references_json: values[7], version: 1, created_by: values[8], updated_by: values[9],
            created_at: values[10], updated_at: values[11], published_at: null
          };
          entries.set(row.id, row);
        } else if (sql.startsWith("UPDATE content_entries SET content_type")) {
          const [type, title, summary, body, tags, references, version, editor, updatedAt, id, previousVersion] = values;
          const row = entries.get(id);
          if (row && row.version === previousVersion && !["published", "archived"].includes(row.status)) {
            Object.assign(row, {
              content_type: type, title, summary, body, tags_json: tags,
              references_json: references, version, updated_by: editor, updated_at: updatedAt
            });
          }
        } else if (sql.startsWith("UPDATE content_entries SET status")) {
          const [status, version, editor, updatedAt, publishStatus, publishedAt, resetStatus, id, previousVersion, previousStatus] = values;
          const row = entries.get(id);
          if (row && row.version === previousVersion && row.status === previousStatus) {
            row.status = status;
            row.version = version;
            row.updated_by = editor;
            row.updated_at = updatedAt;
            if (publishStatus === "published") row.published_at = publishedAt;
            if (resetStatus === "draft") row.published_at = null;
          }
        } else if (sql.startsWith("INSERT INTO content_revisions")) {
          if (sql.includes("SELECT id,version")) {
            const [editor, id, version] = values;
            const row = entries.get(id);
            if (row && row.version === version) {
              revisions.push({ ...row, content_id: id, revision: version, editor_email: editor });
            }
          } else {
            revisions.push({
              content_id: values[0], revision: 1, content_type: values[1], status: "draft",
              title: values[2], summary: values[3], body: values[4], tags_json: values[5],
              references_json: values[6], editor_email: values[7], action: "created", created_at: values[8]
            });
          }
        } else if (sql.startsWith("INSERT INTO admin_content_audit_events")) {
          if (sql.includes("SELECT ?,?")) {
            const [eventId, editor, requestId, summary, createdAt, id, version] = values;
            const row = entries.get(id);
            if (row && row.version === version) {
              audit.push({ event_id: eventId, actor_email: editor, action: sql.includes("content.updated") ? "content.updated" : "content.status_changed", content_id: id, request_id: requestId, summary, created_at: createdAt });
            }
          } else {
            audit.push({ event_id: values[0], actor_email: values[1], action: "content.created", content_id: values[2], request_id: values[3], summary: values[4], created_at: values[5] });
          }
        }
      }
      return statements.map(() => ({ success: true, meta: { changes: 1 } }));
    }
  };
};

async function withAdmin(t, callback) {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "content-test-key", alg: "RS256", use: "sig" };
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: jwk.kid })).toString("base64url");
  const claims = Buffer.from(JSON.stringify({
    iss: "https://preview-team.cloudflareaccess.com",
    aud: ["preview-aud"],
    exp: now + 300,
    nbf: now - 10,
    email: "admin@example.test"
  })).toString("base64url");
  const signed = header + "." + claims;
  const jwt = signed + "." + sign("RSA-SHA256", Buffer.from(signed), privateKey).toString("base64url");
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.equal(String(url), "https://preview-team.cloudflareaccess.com/cdn-cgi/access/certs");
    return new Response(JSON.stringify({ keys: [jwk] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    await callback({ jwt, environment: { CF_ACCESS_TEAM_DOMAIN: "preview-team.cloudflareaccess.com", CF_ACCESS_AUD: "preview-aud", ADMIN_EMAILS: "admin@example.test" } });
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("public content API exposes published entries only and returns plain-text content", async () => {
  const DB = database();
  DB.entries.set("123e4567-e89b-42d3-a456-426614174000", {
    id: "123e4567-e89b-42d3-a456-426614174000", slug: "published-python",
    content_type: "article", status: "published", title: "Python",
    summary: "مقدمه", body: "<script>not executed</script>\nمتن",
    tags_json: '["python"]', references_json: '["https://docs.example.test"]',
    version: 2, created_at: "2026-11-23T12:00:00.000Z",
    updated_at: "2026-11-23T12:00:00.000Z", published_at: "2026-11-23T12:00:00.000Z"
  });
  DB.entries.set("223e4567-e89b-42d3-a456-426614174000", {
    id: "223e4567-e89b-42d3-a456-426614174000", slug: "draft-python",
    content_type: "article", status: "draft", title: "Draft",
    summary: "private", body: "not public", tags_json: "[]", references_json: "[]",
    version: 1, created_at: "2026-11-23T12:00:00.000Z",
    updated_at: "2026-11-23T12:00:00.000Z", published_at: null
  });
  const list = await worker.fetch(request("/v1/content"), { DB });
  assert.equal(list.status, 200);
  const payload = await list.json();
  assert.equal(payload.count, 1);
  assert.equal(payload.items[0].slug, "published-python");
  assert.equal(Object.hasOwn(payload.items[0], "body"), false);

  const detail = await worker.fetch(request("/v1/content/published-python"), { DB });
  assert.equal(detail.status, 200);
  const item = (await detail.json()).item;
  assert.equal(item.body, "<script>not executed</script>\nمتن");
  assert.deepEqual(item.tags, ["python"]);
  assert.equal((await worker.fetch(request("/v1/content/draft-python"), { DB })).status, 404);
});

test("admin content lifecycle requires Access and uses explicit review, approval and publication transitions", async () => {
  const DB = database();
  await withAdmin(null, async ({ jwt, environment }) => {
    const env = { DB, ...environment };
    const unauthenticated = await worker.fetch(request("/v1/admin/content", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "safe-python-intro", type: "article", title: "Python", summary: "intro", body: "body" })
    }), env);
    assert.equal(unauthenticated.status, 401);

    const headers = { "Content-Type": "application/json", "Cf-Access-Jwt-Assertion": jwt };
    const created = await worker.fetch(request("/v1/admin/content", {
      method: "POST", headers,
      body: JSON.stringify({
        slug: "safe-python-intro", type: "article", title: "Python مقدماتی",
        summary: "مروری بر مبانی", body: "محتوای آموزشی ساده",
        tags: ["python", "آموزش"],
        references: ["https://docs.example.test/python"]
      })
    }), env);
    assert.equal(created.status, 201);
    let item = (await created.json()).item;
    assert.equal(item.status, "draft");
    assert.equal(item.version, 1);

    assert.equal((await worker.fetch(request("/v1/content"), { DB })).status, 200);
    assert.equal((await worker.fetch(request("/v1/content/safe-python-intro"), { DB })).status, 404);

    const changed = await worker.fetch(request("/v1/admin/content/" + item.id, {
      method: "PATCH", headers,
      body: JSON.stringify({ version: 1, summary: "چکیده اصلاح‌شده", body: "نسخه دوم" })
    }), env);
    assert.equal(changed.status, 200);
    item = (await changed.json()).item;
    assert.equal(item.version, 2);
    assert.equal(item.summary, "چکیده اصلاح‌شده");

    for (const [status, version] of [["review", 2], ["approved", 3], ["published", 4]]) {
      const transition = await worker.fetch(request("/v1/admin/content/" + item.id + "/status", {
        method: "POST", headers, body: JSON.stringify({ status, version })
      }), env);
      assert.equal(transition.status, 200);
      item = (await transition.json()).item;
      assert.equal(item.status, status);
    }

    const published = await worker.fetch(request("/v1/content/safe-python-intro"), { DB });
    assert.equal(published.status, 200);
    assert.equal((await published.json()).item.body, "نسخه دوم");

    const locked = await worker.fetch(request("/v1/admin/content/" + item.id, {
      method: "PATCH", headers, body: JSON.stringify({ version: 5, title: "متن ویرایش‌شده" })
    }), env);
    assert.equal(locked.status, 409);
    assert.ok(DB.revisions.length >= 5);
    assert.ok(DB.audit.length >= 5);

    const revisions = await worker.fetch(request("/v1/admin/content/" + item.id + "/revisions?limit=50", { headers }), env);
    assert.equal(revisions.status, 200);
    const revisionPayload = await revisions.json();
    assert.ok(revisionPayload.items.length >= 5);
    assert.deepEqual(revisionPayload.items[0].tags, ["python", "آموزش"]);
    assert.equal(Object.hasOwn(revisionPayload.items[0], "tags_json"), false);

    const audit = await worker.fetch(request("/v1/admin/content-audit-events?limit=20", { headers }), env);
    assert.equal(audit.status, 200);
    assert.ok((await audit.json()).events.length >= 5);

    const adminPage = await worker.fetch(request("/admin", { headers }), env);
    assert.equal(adminPage.status, 200);
    const adminHtml = await adminPage.text();
    assert.match(adminHtml, /contentAdminPanel/);
    assert.match(adminHtml, /contentRevisionList/);
    assert.match(adminHtml, /window\.confirm/);
  });
});

test("content validation rejects non-HTTPS references, malformed slugs and oversized fields", async () => {
  const DB = database();
  await withAdmin(null, async ({ jwt, environment }) => {
    const env = { DB, ...environment };
    const headers = { "Content-Type": "application/json", "Cf-Access-Jwt-Assertion": jwt };
    for (const input of [
      { slug: "Bad Slug", type: "article", title: "Title", summary: "Summary", body: "Body" },
      { slug: "valid-slug", type: "article", title: "Title", summary: "Summary", body: "Body", references: ["http://example.test"] },
      { slug: "valid-slug", type: "article", title: "Title", summary: "Summary", body: "Body", tags: ["x".repeat(41)] },
      { slug: "valid-slug", type: "article", title: "Title", summary: "Summary", body: "x".repeat(12001) }
    ]) {
      const response = await worker.fetch(request("/v1/admin/content", {
        method: "POST", headers, body: JSON.stringify(input)
      }), env);
      assert.equal(response.status, 400);
    }
    assert.equal(DB.entries.size, 0);
  });
});
