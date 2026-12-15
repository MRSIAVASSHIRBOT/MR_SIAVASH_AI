import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

const [ai, software, security, research, lab, css] = await Promise.all([
  "ai-engineering.html",
  "software-engineering.html",
  "cybersecurity.html",
  "research.html",
  "lab.html",
  "assets/css/discipline-pages.css",
].map(read));

const pages = [
  ["ai-engineering.html", ai, "discipline-page--ai", "ai-lifecycle"],
  ["software-engineering.html", software, "discipline-page--software", "software-flow"],
  ["cybersecurity.html", security, "discipline-page--security", "security-boundary-flow"],
  ["research.html", research, "discipline-page--research", "research-register"],
  ["lab.html", lab, "discipline-page--lab", "lab-experiment-list"],
];

test("discipline routes preserve Persian RTL semantics and unique editorial structures", () => {
  for (const [file, html, pageClass, structure] of pages) {
    assert.match(html, /<html lang="fa" dir="rtl">/, file);
    assert.match(html, /class="skip-link"/, file);
    assert.match(html, /<main id="main"/, file);
    assert.match(html, new RegExp(pageClass), file);
    assert.match(html, new RegExp(structure), file);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, file);
    assert.match(html, /<section\b[^>]*aria-labelledby=/, file);
    assert.doesNotMatch(html, /class="card-grid"/, file);
    assert.doesNotMatch(html, /در حال دریافت|فهرست .* در دسترس نیست/, file);
  }
});

test("engineering pages teach distinct subject-specific decisions", () => {
  assert.match(ai, /صورت‌بندی مسئله/);
  assert.match(ai, /Precision|Recall|F1/);
  assert.match(ai, /NIST AI RMF/);
  assert.match(software, /قرارداد/);
  assert.match(software, /UNIT|INTEGRATION|CONTRACT/);
  assert.match(software, /assertRaises/);
  assert.match(security, /مرز اعتماد/);
  assert.match(security, /اعتبارسنجی سمت سرور/);
  assert.match(security, /OWASP Top 10/);
});

test("research and laboratory distinguish proposals from executed results", () => {
  assert.match(research, /نتیجهٔ آزمایش منتشرشده در این صفحه وجود ندارد/);
  assert.equal((research.match(/<b>پیشنهاد/g) || []).length, 3);
  assert.match(lab, /نتیجهٔ جدیدی گزارش نشده است/);
  assert.equal((lab.match(/پیشنهادی · اجرا نشده/g) || []).length, 3);
  assert.match(lab, /دادهٔ ساختگی/);
  assert.match(lab, /مالکیت یا مجوز روشن/);
  assert.doesNotMatch(research, /نتیجهٔ قطعی آزمایش/);
  assert.doesNotMatch(lab, /آزمایش با موفقیت انجام شد/);
});

test("external references are HTTPS, open in a new tab, and use safe link relations", () => {
  for (const [file, html] of pages) {
    const links = [...html.matchAll(/<a\b[^>]*href="(https:[^"]+)"[^>]*>/g)];
    assert.ok(links.length >= 2, file);
    for (const [fullTag, href] of links) {
      assert.equal(new URL(href).protocol, "https:", file);
      assert.match(fullTag, /target="_blank"/, href);
      assert.match(fullTag, /rel="[^"]*noopener[^"]*"/, href);
      assert.match(fullTag, /rel="[^"]*noreferrer[^"]*"/, href);
    }
  }
});

test("the new editorial components have route-specific responsive layouts", () => {
  for (const selector of [
    ".ai-lifecycle-panel",
    ".ai-metric-columns",
    ".software-flow",
    ".software-architecture-ledger",
    ".software-test-grid",
    ".security-boundary-flow",
    ".security-control-list",
    ".research-register",
    ".research-method-line",
    ".lab-experiment-list",
    ".lab-record-fields",
  ]) assert.ok(css.includes(selector), selector);
  assert.match(css, /@media \(max-width: 980px\)/);
  assert.match(css, /@media \(max-width: 700px\)/);
  assert.match(css, /@media \(max-width: 420px\)/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /animation-duration:\s*0\.01ms/);
});
