import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const pages = ["research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html", "identity.html"];

test("Digital Identity pages have static shell entries and offline navigation fallbacks", () => {
  assert.match(worker, /CACHE_NAME = CACHE_PREFIX \+ "v104"/);
  for (const page of pages) {
    assert.ok(worker.includes('"./' + page + '"'), "missing shell entry for " + page);
    assert.ok(worker.includes('requestUrl: new URL("./' + page + '", scopeUrl).href, cacheUrl: new URL("./' + page + '", scopeUrl).href'), "missing offline navigation target for " + page);
  }
});

const identity = await readFile(new URL("../identity.html", import.meta.url), "utf8");
const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
const projects = await readFile(new URL("../projects.html", import.meta.url), "utf8");
const sitemap = await readFile(new URL("../sitemap.xml", import.meta.url), "utf8");
const publication = await readFile(new URL("../scripts/verify-pages-publication.mjs", import.meta.url), "utf8");

test("Digital Identity profile is linked from primary entry points and included in sitemap", () => {
  assert.match(home, /href="\.\/identity\.html"/);
  assert.match(projects, /href="\.\/identity\.html"/);
  assert.match(sitemap, /<loc>https:\/\/mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI\/identity\.html<\/loc>/);
  assert.match(identity, /<html lang="fa" dir="rtl">/);
  assert.match(identity, /rel="canonical" href="https:\/\/mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI\/identity\.html"/);
  assert.match(identity, /class="skip-link" href="#main"/);
  assert.match(identity, /id="main"/);
});

test("Digital Identity profile links to source-backed work and public technical activity", () => {
  for (const href of [
    "https://github.com/MRSIAVASSHIRBOT",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_EL_AI",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_EL_AGENT",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/commits/main",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pulls",
    "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions"
  ]) assert.ok(identity.includes(href), "missing evidence link " + href);
  assert.match(identity, /۱۲ درس/);
  assert.match(identity, /شش مسیر و ۳۰ فصل/);
  assert.match(identity, /ادعای مهارت تأییدنشده/);
  assert.match(identity, /آمار زنده یا شمارندهٔ ساختگی نمایش نمی‌دهد/);
  assert.match(identity, /این سایت سلامت runtime محلی Hub را بررسی نمی‌کند/);
});

test("Digital Identity pages are discoverable and publication-verified", () => {
  for (const page of ["identity.html", ...pages]) {
    assert.ok(sitemap.includes("/" + page), "missing sitemap entry for " + page);
    assert.ok(publication.includes('"' + page + '"'), "missing publication manifest entry for " + page);
  }
});
