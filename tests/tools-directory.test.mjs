import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../tools.html", import.meta.url), "utf8");
const workbenchHtml = await readFile(new URL("../json-workbench.html", import.meta.url), "utf8");
const js = await readFile(new URL("../assets/js/tools.js", import.meta.url), "utf8");
const css = await readFile(new URL("../assets/css/tools.css", import.meta.url), "utf8");
const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
const projects = await readFile(new URL("../projects.html", import.meta.url), "utf8");
const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
const publication = await readFile(new URL("../scripts/verify-pages-publication.mjs", import.meta.url), "utf8");
const accessibility = await readFile(new URL("../scripts/site-accessibility-e2e.cjs", import.meta.url), "utf8");

test("tools directory exposes a Persian RTL page with canonical metadata and the shared visual system", () => {
  assert.match(html, /<html lang="fa" dir="rtl">/);
  assert.match(html, /rel="canonical" href="https:\/\/mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI\/tools\.html"/);
  assert.match(html, /property="og:url"/);
  assert.match(html, /name="twitter:card"/);
  assert.match(html, /<main id="main"/);
  assert.match(html, /class="skip-link" href="#main"/);
  assert.ok(html.includes('href="./assets/css/public-design-system.css"'));
});

test("tool cards distinguish existing tools and their actual availability boundaries", () => {
  for (const route of [
    "./python.html",
    "./academy.html",
    "./subtitle-studio.html",
    "./academy-content-studio.html",
    "./ai-workspace.html",
    "./studio.html",
    "./learn.html#security-ai",
    "./json-workbench.html"
  ]) assert.ok(html.includes('href="' + route + '"'), "missing tool link " + route);
  assert.equal((html.match(/data-tool-card/g) || []).length, 8);
  assert.match(html, /فایل‌های انتخابی به سرور ارسال نمی‌شوند/);
  assert.match(html, /ارسال پرسش به Gateway فقط پس از انتخاب حالت آنلاین و تأیید همان پرسش/);
  assert.match(html, /انتشار عمومی خودکار انجام نمی‌شود/);
  assert.match(html, /اتصال API انتشار.*پیاده‌سازی نشده است/);
  assert.match(html, /اعتبارسنجی، قالب‌بندی و فشرده‌سازی JSON در مرورگر/);
  assert.match(workbenchHtml, /پردازش محلی/);
  assert.match(workbenchHtml, /از مرورگر خارج نمی‌شوند/);
  assert.match(workbenchHtml, /۶۴ کیبی‌بایت/);
});

test("search and category filters use bounded, accessible native controls", () => {
  assert.match(html, /<label class="sr-only" for="toolsSearch"/);
  assert.match(html, /id="toolsSearch" type="search" maxlength="100"/);
  assert.match(html, /id="toolsResultCount" aria-live="polite"/);
  assert.match(html, /id="toolsEmpty" hidden/);
  assert.match(html, /<div class="tools-filters" role="group" aria-label="دسته‌بندی ابزارها">/);
  assert.equal((html.match(/aria-controls="toolsGrid"/g) || []).length, 5);
  for (const category of ["all", "learning", "creation", "ai", "security"]) {
    assert.match(html, new RegExp('data-tool-filter="' + category + '"'));
  }
  assert.match(js, /setAttribute\("aria-pressed"/);
  assert.match(js, /card\.hidden=/);
  assert.match(js, /toLocaleLowerCase\("fa"\)/);
  assert.match(js, /slice\(0,100\)/);
  assert.match(js, /replace\(\/\[يى\]\//);
  assert.match(css, /@media\(max-width:520px\)/);
  assert.match(css, /min-height:48px/);
  assert.match(css, /min-height:44px/);
});

test("tools directory is fully precached and served through offline navigation routing", () => {
  assert.match(worker, /CACHE_NAME = CACHE_PREFIX \+ "v89"/);
  assert.match(worker, /"\.\/tools\.html"/);
  assert.ok(worker.includes('"./assets/css/site-visual-compact.css"'));
  assert.match(worker, /"\.\/assets\/css\/tools\.css"/);
  assert.match(worker, /"\.\/assets\/js\/tools\.js"/);
  assert.match(worker, /requestUrl: new URL\("\.\/tools\.html", scopeUrl\)\.href, cacheUrl: new URL\("\.\/tools\.html", scopeUrl\)\.href/);
  assert.ok(worker.includes('requestUrl: new URL("./identity.html", scopeUrl).href, cacheUrl: new URL("./identity.html", scopeUrl).href'));
});

test("home and projects pages link to the tools directory", () => {
  assert.match(home, /href="\.\/tools\.html"/);
  assert.match(projects, /href="\.\/tools\.html"/);
});

test("identity and tools public routes are listed in sitemap and publication manifest", () => {
  assert.match(sitemap, /\/identity\.html/);
  assert.match(sitemap, /\/tools\.html/);
  for (const asset of ["identity.html", "tools.html", "json-workbench.html", "assets/css/json-workbench.css", "assets/js/json-workbench.js", "assets/js/json-workbench-core.mjs", "content.html", "research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html", "assets/css/tools.css", "assets/css/site-visual-compact.css", "assets/js/tools.js", "assets/css/content.css", "assets/js/content.js"]) {
    assert.ok(publication.includes('"' + asset + '"'), asset);
  }
});

test("tools page is included in the full accessibility and responsive route audit", () => {
  assert.match(accessibility, /const ROUTES = \[.*?tools\.html.*?json-workbench\.html/s);
  assert.match(accessibility, /"privacy\.html", "tools\.html", "json-workbench\.html", "content\.html"\]\.includes\(route\)/);
  assert.match(accessibility, /contentHtmlCached: await cached\("content\.html"\)/);
  assert.match(accessibility, /contentCssCached: await cached\("assets\/css\/content\.css"\)/);
  assert.match(accessibility, /contentJsCached: await cached\("assets\/js\/content\.js"\)/);
});
