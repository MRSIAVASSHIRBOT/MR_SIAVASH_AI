import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("active site stylesheet defines the graphite and restrained-green system for dark and light themes", async () => {
  const css = await read("assets/css/public-design-system.source.css");
  assert.match(css, /--bg:\s*#111820/);
  assert.match(css, /--surface:\s*#192532/);
  assert.match(css, /--text:\s*#edf1f4/);
  assert.match(css, /--accent:\s*#82b99a/);
  assert.match(css, /--accent-strong:\s*#b7dfc8/);
  assert.match(css, /--bg:\s*#f1eee8/);
  assert.match(css, /--accent:\s*#477a67/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /forced-colors:\s*active/);
  assert.match(css, /--copper:\s*#82b99a/);
});

test("privacy page uses the same application shell, theme control, navigation and footer", async () => {
  const privacy = await read("privacy.html");
  const home = await read("index.html");
  assert.match(privacy, /href="\.\/assets\/css\/style\.css"/);
  assert.match(privacy, /href="\.\/assets\/css\/privacy\.css"/);
  assert.match(privacy, /href="\.\/assets\/css\/public-design-system\.css"/);
  assert.match(privacy, /src="\.\/assets\/js\/main\.js"/);
  assert.match(privacy, /id="themeToggle"/);
  assert.match(privacy, /id="menuToggle"/);
  assert.match(privacy, /class="site-header"/);
  assert.match(privacy, /class="site-footer"/);
  assert.match(privacy, /aria-current="page">حریم خصوصی<\/a>/);
  assert.match(home, /href="\.\/privacy\.html">حریم خصوصی<\/a>/);
  assert.match(privacy, /<html lang="fa" dir="rtl">/);
  assert.match(privacy, /<main id="main"/);
  assert.equal((privacy.match(/<h1\b/g) || []).length, 1);
});

test("privacy disclosures retain the product's current data-handling statements", async () => {
  const privacy = await read("privacy.html");
  for (const phrase of [
    "برای هر سؤال، تأیید صریح لازم است",
    "فقط متن سؤال جاری به Gateway ارسال می‌شود",
    "شناسهٔ مشتق‌شده از IP و به‌صورت هش",
    "کلید خصوصی به‌صورت هش‌شده ذخیره می‌شود",
    "۹۰ روز از آخرین به‌روزرسانی",
    "رمز عبور، کلید API، کلید خصوصی",
    "با حساب ابری همگام‌سازی نمی‌شوند",
    "ادعای تأیید یا انطباق حقوقی"
  ]) {
    assert.ok(privacy.includes(phrase), "missing privacy disclosure: " + phrase);
  }
  assert.match(privacy, /id="support-status"/);
  assert.match(privacy, /id="ticket-data"/);
  assert.match(privacy, /id="retention"/);
  assert.match(privacy, /id="sensitive-data"/);
  assert.match(privacy, /id="local-workspace"/);
  assert.match(privacy, /id="scope"/);
});

test("privacy CSP remains restrictive and all page styling is self-hosted", async () => {
  const privacy = await read("privacy.html");
  assert.match(privacy, /default-src 'self'/);
  assert.match(privacy, /script-src 'self'/);
  assert.match(privacy, /style-src 'self'/);
  assert.match(privacy, /object-src 'none'/);
  assert.match(privacy, /base-uri 'self'/);
  assert.match(privacy, /frame-src 'none'/);
  assert.doesNotMatch(privacy, /unsafe-inline|unsafe-eval/);
  assert.doesNotMatch(privacy, /<link rel="stylesheet" href="https?:\/\//);
  assert.doesNotMatch(privacy, /<style\b|\sstyle=/i);
});

test("PWA metadata, active theme controller, and offline shell use the graphite v95 release", async () => {
  const manifest = JSON.parse(await read("manifest.webmanifest"));
  const index = await read("index.html");
  const privacy = await read("privacy.html");
  const themeJs = await read("assets/js/visual-themes.js");
  const sw = await read("sw.js");
  assert.equal(manifest.theme_color, "#08171d");
  assert.equal(manifest.background_color, "#08171d");
  assert.match(index, /name="theme-color" content="#08171d"/);
  assert.match(privacy, /name="theme-color" content="#08171d"/);
  assert.match(themeJs, /classic:\s*\{\s*dark:\s*"#08171d",\s*light:\s*"#eef7f6"/);
  const siteWide = await read("assets/css/site-wide-design.css");
  assert.match(siteWide, /--accent:\s*#50d5c7/);
  assert.match(themeJs, /boy:\s*\{\s*dark:\s*"#0d1724",\s*light:\s*"#edf5f9"/);
  assert.match(themeJs, /girl:\s*\{\s*dark:\s*"#1a1422",\s*light:\s*"#fff2f8"/);
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v95"/);
  for (const asset of ["./privacy.html", "./404.html", "./favicon.svg", "./assets/css/style.css", "./assets/css/public-design-system.css", "./assets/css/site-visual-system.css", "./assets/css/site-visual-compact.css", "./assets/css/workspace-visual-system.css", "./assets/css/privacy.css", "./assets/js/main.js"]) {
    assert.ok(sw.includes('"' + asset + '"'), "offline shell must include " + asset);
  }
});

test("responsive browser audit measures both required viewports and captures runtime/network failures", async () => {
  const audit = await read("scripts/site-accessibility-e2e.cjs");
  assert.ok(audit.indexOf('await page.setViewportSize({ width: 390, height: 844 });') <
    audit.indexOf('await page.goto("http://127.0.0.1:4174/" + route'),
    "every route must reset to the 390px mobile viewport before navigation");
  assert.match(audit, /const RESPONSIVE_VIEWPORTS = \[/);
  for (const viewport of [
    /width: 320, height: 640/, /width: 360, height: 800/, /width: 390, height: 844/,
    /width: 768, height: 1024/, /width: 844, height: 390/, /width: 1024, height: 768/,
    /width: 1440, height: 900/
  ]) assert.match(audit, viewport);
  assert.match(audit, /setViewportSize\(\{ width: viewport\.width, height: viewport\.height \}\)/);
  assert.match(audit, /document\.documentElement\.scrollWidth/);
  assert.match(audit, /window\.innerWidth/);
  assert.match(audit, /requestfailed/);
  assert.match(audit, /consoleErrors/);
  assert.match(audit, /failedResponses/);
  assert.match(audit, /pageErrors/);
  assert.match(audit, /assets\/css\/style\.css/);
  assert.match(audit, /assets\/css\/privacy\.css/);
  assert.match(audit, /serviceWorkerState\.declaredCacheVersion !== "v95"/);
  assert.match(audit, /active Service Worker v95/);
  assert.doesNotMatch(audit, /active Service Worker v84/);
  assert.match(audit, /serviceWorkers: "allow"/);
  assert.match(audit, /registration\?\.active/);
  assert.match(audit, /privacyHtmlCached/);
  assert.match(audit, /privacyCssCached/);
  assert.match(audit, /cacheName !== "mr-siavash-ai-shell-v95"/);
  assert.match(audit, /Mobile 390x844/);
  assert.match(audit, /Desktop 1440x900/);
});

test("Pages publication verification checks privacy HTML and its dedicated stylesheet", async () => {
  const verifier = await read("scripts/verify-pages-publication.mjs");
  assert.match(verifier, /"privacy\.html"/);
  assert.match(verifier, /"assets\/css\/privacy\.css"/);
  assert.match(verifier, /"assets\/css\/style\.css"/);
  assert.ok(verifier.includes('"assets/css/public-design-system.css"'));
  assert.ok(verifier.includes('"assets/css/site-visual-system.css"'));
  assert.ok(verifier.includes('"assets/css/workspace-visual-system.css"'));
  assert.ok(verifier.includes('"assets/css/site-visual-compact.css"'));
});

