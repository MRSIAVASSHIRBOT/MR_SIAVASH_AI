import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [html, css, editorialCss, js, sw, catalogText, searchText] = await Promise.all([
  read("studio.html"),
  read("studio-portfolio.css"),
  read("editorial-rebuild.css"),
  read("studio-portfolio.js"),
  read("sw.js"),
  read("project-catalog.json"),
  read("search-index.json")
]);
const catalog = JSON.parse(catalogText);
const search = JSON.parse(searchText);
const section = (source, startMarker, endMarker) => {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, "missing section boundaries: " + startMarker);
  return source.slice(start, end);
};
const primary = section(html, '<section class="section-block" id="projects">', '<section class="section-block side-project-section"');
const side = section(html, '<section class="section-block side-project-section" id="side-projects">', '<section id="resumePrint"');
const print = section(html, '<section id="resumePrint"', "</body>");

test("portfolio disclosure controls meet contrast on the light editorial surface and avoid mobile shadow overflow", () => {
  assert.ok(editorialCss.includes(".project-card .project-details summary{color:#315f9a!important}"));
  assert.ok(editorialCss.includes(".project-card .project-details p"));
  assert.ok(editorialCss.includes('@media(max-width:640px){body[data-route-family="studio"] .studio-hero-art{box-shadow:none!important}}'));
});

test("portfolio lists exactly the four canonical products in its primary project grid", () => {
  const ids = [...primary.matchAll(/data-project="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids, ["hub", "site", "telegram", "agent"]);
  for (const name of ["MR_SIAVASH_AI", "MR_SIAVASH_HUB_AI", "MR_SIAVASH_EL_AI", "MR_SIAVASH_EL_AGENT"]) {
    assert.ok(primary.includes(name), "missing core product " + name);
  }
  assert.doesNotMatch(primary, /Gshop/);
});

test("Gshop remains discoverable as a side project without entering the four-product portfolio", () => {
  assert.match(side, /Gshop/);
  assert.match(side, /پروژه‌های جانبی/);
  assert.match(side, /در شمار چهار محصول اصلی اکوسیستم قرار نمی‌گیرد/);
  assert.match(side, /data-save-project="gshop"/);
  assert.doesNotMatch(primary, /data-project="gshop"/);
});

test("EL_AI evidence distinguishes the last known production Worker from newer main commits", () => {
  assert.match(primary, /Worker/);
  assert.match(primary, /نسخهٔ ۶۴/);
  assert.match(primary, /۱۰۰٪ ترافیک/);
  assert.match(primary, /6bbe1a1/);
  assert.match(primary, /98eeacd/);
  assert.match(primary, /بدون read-back تازه/);
  assert.match(primary, /@MR_SIAVASH_EL_AI_BOT/);
  assert.doesNotMatch(primary, /هیچ توکن ربات تلگرام پیکربندی نشده/);
  assert.doesNotMatch(primary, /اتصال زندهٔ ربات انجام نشده/);
});

test("all four product cards provide a source repository and current evidence", () => {
  for (const [id, sha] of [
    ["hub", "269add9"],
    ["site", "3d61e4c"],
    ["telegram", "98eeacd"],
    ["agent", "e23e2b4"]
  ]) {
    const card = primary.slice(primary.indexOf('data-project="' + id + '"'));
    assert.ok(card.includes(sha), "missing current evidence for " + id);
    assert.match(card, /https:\/\/github\.com\/MRSIAVASSHIRBOT\//);
  }
  assert.match(primary, /پذیرش فیزیکی Windows/);
  assert.match(primary, /local-first/);
});

test("print portfolio mirrors the canonical four products and keeps side projects separate", () => {
  const printCore = section(print, "<h2>چهار محصول اصلی اکوسیستم</h2>", "<section><h2>پروژه‌های جانبی</h2>");
  const printSide = section(print, "<section><h2>پروژه‌های جانبی</h2>", "<section><h2>اصول کار</h2>");
  for (const name of ["MR_SIAVASH_AI", "MR_SIAVASH_HUB_AI", "MR_SIAVASH_EL_AI", "MR_SIAVASH_EL_AGENT"]) {
    assert.ok(printCore.includes(name), "print view is missing " + name);
  }
  assert.match(printSide, /Gshop/);
  assert.match(print, /بازبینی شواهد عمومی: ۱۵ دسامبر ۲۰۲۶/);
  assert.doesNotMatch(print, /۱۲ نوامبر ۲۰۲۶|هیچ توکن ربات تلگرام پیکربندی نشده/);
});

test("project catalog is a validated four-item canonical data source", () => {
  assert.equal(catalog.schema, "mrsiavash-ai/project-catalog");
  assert.equal(catalog.version, 1);
  assert.equal(catalog.updated_on, "2026-12-15");
  assert.deepEqual(new Set(catalog.projects.map(item => item.id)), new Set(["site", "hub", "telegram", "agent"]));
  assert.ok(catalog.projects.every(item => item.repository_url.startsWith("https://github.com/MRSIAVASSHIRBOT/")));
  const bot = catalog.projects.find(item => item.id === "telegram");
  assert.equal(bot.bot_username, "@MR_SIAVASH_EL_AI_BOT");
  assert.match(bot.runtime_note, /Worker تولیدی نسخهٔ ۶۴/);
  assert.match(bot.runtime_note, /لزوماً روی Production منتشر نشده‌اند/);
});

test("studio bookmarks preserve the old EL_AI key while storing the canonical Telegram project id", () => {
  assert.match(js, /mr-siavash-ai\.studio\.saved\.v1/);
  assert.match(js, /"hub","site","gshop","telegram","agent","elai"/);
  assert.match(js, /x==="elai"\?"telegram":x/);
  assert.match(js, /async function loadProjectCatalog\(\)/);
  assert.match(js, /fetch\("\.\/project-catalog\.json"/);
  assert.match(js, /credentials:"same-origin"/);
  assert.match(js, /textContent=item\.status\.label/);
  assert.match(js, /textContent=item\.summary/);
  assert.match(js, /textContent=item\.evidence\.label/);

  assert.match(html, /data-save-project="telegram"/);
  assert.match(html, /data-save-project="agent"/);
  assert.match(html, /data-save-project="gshop"/);
  assert.match(js, /clipboard\.writeText/);
  assert.doesNotMatch(js, /\beval\s*\(|new Function/);
});

test("studio keeps accessible search, filter, bookmark and print controls", () => {
  assert.match(html, /id="projectSearch"/);
  assert.match(html, /data-project-filter="saved"/);
  assert.match(html, /id="savedProjects"/);
  assert.match(html, /id="printResume"/);
  assert.match(html, /id="resumePrint"/);
  assert.match(js, /window\.print\(\)/);
  assert.match(css, /@media print/);
  assert.match(css, /@media\(max-width:640px\)/);
  assert.ok(css.includes(".project-card-head{align-items:flex-start;flex-wrap:wrap}"));
  assert.ok(css.includes("grid-template-columns:minmax(0,1fr)"));
  assert.ok(css.includes(".project-card{min-width:0;"));
  assert.ok(css.includes(".project-card-foot{align-items:flex-start;flex-wrap:wrap}"));
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /forced-colors:active/);
});

test("portfolio entries are indexed with the four-product and side-project distinction", () => {
  assert.equal(search.schema, "mr-siavash-ai-search-index");
  const projects = search.items.find(item => item.id === "page-projects");
  const evidence = search.items.find(item => item.id === "page-project-evidence");
  assert.ok(projects.description.includes("MR_SIAVASH_EL_AGENT"));
  assert.ok(projects.description.includes("پروژه‌های جانبی"));
  assert.ok(evidence.description.includes("read-back") || evidence.description.includes("read-backهای"));
  assert.ok(search.items.some(item => item.href === "./studio.html#side-projects"));
});

test("studio and lazy project assets are part of offline shell v105", () => {
  assert.match(html, /studio-portfolio\.css/);
  assert.match(html, /studio-portfolio\.js/);
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v105"/);
  for (const asset of ["studio.html", "studio-portfolio.css", "studio-portfolio.js", "project-catalog.json", "assets/js/project-catalog.js", "assets/css/project-catalog.css"]) {
    assert.ok(sw.includes('"./' + asset + '"'), "missing offline asset " + asset);
  }
});
