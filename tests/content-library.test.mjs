import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [html, js, css, manifest, sitemap, openapi, validator, worker] = await Promise.all([
  "content.html",
  "assets/js/content.js",
  "assets/css/content.css",
  "scripts/verify-pages-publication.mjs",
  "sitemap.xml",
  "docs/backend/openapi.yaml",
  "scripts/validate-openapi.rb",
  "sw.js"
].map(read));

test("public content library has Persian RTL, canonical metadata, shared visual system and accessible controls", () => {
  assert.match(html, /<html lang="fa" dir="rtl">/);
  assert.match(html, /rel="canonical" href="https:\/\/mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI\/content\.html"/);
  assert.match(html, /<main id="main"/);
  assert.match(html, /class="skip-link"/);
  assert.ok(html.includes("public-design-system.css"));
  assert.match(html, /id="contentSearch" type="search" maxlength="100"/);
  assert.match(html, /id="contentType"/);
  assert.match(html, /id="contentStatus" role="status" aria-live="polite"/);
  assert.match(html, /id="contentList" aria-live="polite"/);
  assert.match(html, /id="contentArticleBody"/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
});

test("public renderer uses text nodes for content and validates external references", () => {
  assert.match(js, /API = "https:\/\/mr-siavash-ai-gateway\.mrsiavashirbot\.workers\.dev\/v1"/);
  assert.match(js, /credentials: "omit"/);
  assert.match(js, /cache: "no-store"/);
  assert.ok(js.includes('new URLSearchParams({ limit: "30" })'), "public library page size must stay within Gateway's 30-item API cap");
  assert.ok(js.includes("slug.length <= 100"), "public detail route must accept the Gateway's 100-character slug limit");
  assert.match(js, /\.textContent = item\.body/);
  assert.match(js, /typeof item\?\.content_type === "string"/);
  assert.ok(js.includes("return TYPE_LABELS[contentType] ||"), "content labels must resolve through the API content_type helper");
  assert.equal((js.match(/contentTypeLabel\(item\)/g) || []).length, 3, "cards and detail views must use the API content_type field");
  assert.match(js, /url\.protocol !== "https:"/);
  assert.match(js, /noopener noreferrer nofollow/);
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.match(js, /encodeURIComponent\(item\.slug\)/);
  assert.match(js, /MAX_SAFE_INTEGER|slice\(0, 100\)/);
});

test("content cards and mobile layout use shared Dark Emerald responsive tokens", () => {
  assert.match(html, /assets\/css\/content\.css/);
  assert.match(html, /assets\/js\/content\.js/);
  assert.match(css, /var\(--surface\)/);
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(css, /grid-template-columns:1fr/);
  assert.match(css, /overflow-wrap:anywhere/);
});

test("content page and its assets are in the exact Pages publication manifest and sitemap", () => {
  for (const asset of ["content.html", "assets/css/content.css", "assets/css/site-visual-compact.css", "assets/js/content.js"]) {
    assert.ok(manifest.includes('"' + asset + '"'), asset);
  }
  assert.match(sitemap, /\/content\.html/);
});

test("content library shell assets and direct route are available offline in cache v102", () => {
  assert.ok(worker.includes('const CACHE_NAME = CACHE_PREFIX + "v102";'));
  for (const asset of ["./content.html", "./assets/css/content.css", "./assets/css/site-visual-compact.css", "./assets/js/content.js"]) {
    assert.ok(worker.includes('"' + asset + '"' + ""), "missing offline shell asset " + asset);
  }
  assert.ok(worker.includes('requestUrl: new URL("./content.html", scopeUrl).href, cacheUrl: new URL("./content.html", scopeUrl).href'));
});

test("OpenAPI contract protects admin editorial routes and leaves only published reads public", () => {
  assert.match(openapi, /^  \/content:/m);
  assert.match(openapi, /^  \/content\/\{slug\}:/m);
  assert.match(openapi, /^  \/admin\/content:/m);
  assert.match(openapi, /security:\n\s+- cloudflareAccess: \[\]/);
  assert.match(openapi, /ContentPayloadTooLarge/);
  assert.match(openapi, /32 KiB content endpoint limit/);
  assert.match(validator, /must require cloudflareAccess/);
  assert.match(validator, /public content catalog and slug routes must be documented/);
});
