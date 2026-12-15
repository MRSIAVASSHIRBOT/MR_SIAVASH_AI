import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://mrsiavasshirbot.github.io/MR_SIAVASH_AI/";

async function read(path) {
  return readFile(resolve(ROOT, path), "utf8");
}

test("UAI descriptor is explicit, versioned, and public read-only", async () => {
  const descriptor = JSON.parse(await read(".well-known/agent-interface.json"));
  assert.equal(descriptor.schema, "mr-siavash-ai/uai");
  assert.equal(descriptor.version, "1.0.0");
  assert.equal(descriptor.site.base_url, BASE);
  assert.equal(descriptor.site.language, "fa-IR");
  assert.equal(descriptor.access_policy.mode, "public_read_only");
  assert.equal(descriptor.capabilities.read_public_html, true);
  assert.equal(descriptor.capabilities.read_public_json, true);
  for (const key of [
    "submit_content",
    "publish_or_edit",
    "execute_tools_or_workflows",
    "access_private_owner_data",
    "bypass_authentication",
  ]) {
    assert.equal(descriptor.capabilities[key], false, key + " must remain disabled in UAI v1");
  }
  assert.equal(descriptor.api.exposed_by_uai_v1, false);
});

test("public content index points only to existing canonical public pages", async () => {
  const index = JSON.parse(await read("agent-index.json"));
  assert.equal(index.schema, "mr-siavash-ai/public-content-index");
  assert.equal(index.version, "1.0.0");
  assert.equal(index.access, "public_read_only");
  assert.ok(Array.isArray(index.pages) && index.pages.length >= 15);
  const seen = new Set();
  for (const page of index.pages) {
    assert.ok(page.id && page.title && page.summary, "every page needs a useful description");
    assert.equal(page.visibility, "public");
    assert.equal(page.access, "read_only");
    assert.equal(page.content_type, "text/html");
    const url = new URL(page.url);
    assert.equal(url.origin, new URL(BASE).origin);
    assert.ok(url.pathname.startsWith(new URL(BASE).pathname));
    assert.ok(!seen.has(page.id), "duplicate page id: " + page.id);
    seen.add(page.id);
    const relative = url.pathname.slice(new URL(BASE).pathname.length);
    await read(relative || "index.html");
  }
});

test("human UAI page links the machine interfaces and has one primary heading", async () => {
  const page = await read("agent.html");
  assert.match(page, /<html lang="fa" dir="rtl">/);
  assert.match(page, /<body data-page="agent">/);
  assert.match(page, /\.well-known\/agent-interface\.json/);
  assert.match(page, /agent-index\.json/);
  assert.match(page, /llms\.txt/);
  assert.equal([...page.matchAll(/<h1\b/gi)].length, 1);
  assert.match(page, /id="main"/);
  const schema = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(schema, "JSON-LD WebPage metadata is required");
  assert.doesNotThrow(() => JSON.parse(schema[1]));
});

test("llms guide, sitemap, navigation, and service worker expose the same UAI entrypoint", async () => {
  const [guide, sitemap, home, main, navigation, worker] = await Promise.all([
    read("llms.txt"), read("sitemap.xml"), read("index.html"),
    read("assets/js/main.js"), read("assets/js/site-navigation.js"), read("sw.js")
  ]);
  assert.match(guide, /\.well-known\/agent-interface\.json/);
  assert.match(guide, /agent-index\.json/);
  assert.match(sitemap, /\/agent\.html/);
  assert.match(home, /agent\.html/);
  assert.ok(navigation.includes("رابط عامل‌ها UAI"));
  assert.match(worker, /CACHE_PREFIX \+ "v102"/);
  assert.match(worker, /\.well-known\/agent-interface\.json/);
  assert.match(worker, /new URL\("\.\/agent\.html"/);
});

test("public pages share one canonical design stylesheet and UAI is in quality checks", async () => {
  const [agent, visual, budget, audit] = await Promise.all([
    read("agent.html"),
    read("assets/css/public-design-system.source.css"),
    read("scripts/static-page-budget.mjs"),
    read("scripts/site-accessibility-e2e.cjs")
  ]);
  assert.match(agent, /href="\.\/assets\/css\/public-design-system\.css"/);
  assert.doesNotMatch(agent, /site-visual-system\.css|site-visual-compact\.css/);
  assert.match(visual, /--bg: #111820/);
  assert.match(visual, /body\[data-page="agent"\]/);
  assert.match(budget, /page: "agent\.html"/);
  assert.match(audit, /"agent\.html"/);
});

test("UAI summary panel is a labeled group, not a nested complementary landmark", async () => {
  const page = await read("agent.html");
  assert.match(page, /<div class="agent-console" role="group" aria-label="خلاصه قرارداد UAI">/);
  assert.doesNotMatch(page, /<aside class="agent-console"/);
});
