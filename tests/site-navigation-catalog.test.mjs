import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [home, projects, identity, studio, mainJs, css, worker, catalogText, searchText] = await Promise.all([
  read("index.html"),
  read("projects.html"),
  read("identity.html"),
  read("studio.html"),
  read("assets/js/main.js"),
  read("assets/css/public-design-system.css"),
  read("sw.js"),
  read("project-catalog.json"),
  read("search-index.json")
]);
const catalog = JSON.parse(catalogText);
const search = JSON.parse(searchText);
const ids = ["site", "hub", "telegram", "agent"];

function pageProjectIds(html) {
  return [...html.matchAll(/data-project-status="([^"]+)"/g)].map(match => match[1]);
}

test("all public project summaries use the same four canonical ecosystem products", () => {
  for (const [name, html] of [["home", home], ["projects", projects], ["identity", identity]]) {
    assert.deepEqual(new Set(pageProjectIds(html)), new Set(ids), name + " project catalog is incomplete or inconsistent");
    assert.equal(pageProjectIds(html).length, 4, name + " must render four canonical products exactly once");
  }
  assert.doesNotMatch(home, /data-project-id="gshop"/);
  assert.doesNotMatch(projects, /data-project-id="gshop"/);
  assert.doesNotMatch(identity, /data-project-id="gshop"/);
});

test("project catalog validates and documents four distinct product boundaries", () => {
  assert.equal(catalog.schema, "mrsiavash-ai/project-catalog");
  assert.equal(catalog.version, 1);
  assert.equal(catalog.updated_on, "2026-12-11");
  assert.deepEqual(new Set(catalog.projects.map(item => item.id)), new Set(ids));
  assert.equal(catalog.projects.length, 4);
  for (const project of catalog.projects) {
    assert.ok(project.repository_url.startsWith("https://github.com/MRSIAVASSHIRBOT/"));
    assert.ok(project.summary.length > 30);
    assert.ok(project.evidence.url.startsWith(project.repository_url + "/commit/"));
    assert.ok(["active", "development"].includes(project.status.tone));
    assert.ok(project.runtime_note.length > 15);
  }
  const telegram = catalog.projects.find(item => item.id === "telegram");
  assert.equal(telegram.bot_username, "@MR_SIAVASH_EL_AI_BOT");
  assert.match(telegram.runtime_note, /Worker تولیدی نسخهٔ ۶۴/);
  assert.match(telegram.runtime_note, /لزوماً روی Production منتشر نشده‌اند/);
  assert.match(catalog.projects.find(item => item.id === "hub").runtime_note, /local-first/);
  assert.match(catalog.projects.find(item => item.id === "agent").runtime_note, /پذیرش فیزیکی Windows/);
});

test("project catalog client uses bounded same-origin JSON and text-only DOM updates", () => {
  assert.match(mainJs, /function projectCatalog\(\)/);
  assert.match(mainJs, /fetch\("\.\/project-catalog\.json"/);
  assert.match(mainJs, /credentials:"same-origin"/);
  assert.match(mainJs, /cache:"no-cache"/);
  assert.match(mainJs, /24\*1024/);
  assert.match(mainJs, /textContent=item\.summary/);
  assert.match(mainJs, /textContent=item\.runtime_note/);
  assert.match(mainJs, /new Set\(\["site","hub","telegram","agent"\]\)/);
  assert.doesNotMatch(mainJs, /innerHTML|insertAdjacentHTML/);
});

test("homepage and projects page keep clear fallback status, summary and evidence text without JavaScript", () => {
  for (const html of [home, projects, identity]) {
    for (const id of ids) {
      assert.match(html, new RegExp('data-project-status="' + id + '"'));
      assert.match(html, new RegExp('data-project-summary="' + id + '"'));
      assert.match(html, new RegExp('data-project-evidence="' + id + '"'));
    }
  }
  assert.match(home, /چهار محصول اصلی/);
  assert.match(home, /Gshop و سایر کارهای مستقل/);
  assert.match(projects, /وضعیت‌ها و شواهد در کاتالوگ مشترک/);
});

test("EL_AI portfolio wording distinguishes active bot from last verified deployed Worker source", () => {
  const sectionStart = studio.indexOf('data-project="telegram"');
  const sectionEnd = studio.indexOf("</article>", sectionStart);
  const elai = studio.slice(sectionStart, sectionEnd);
  assert.match(elai, /@MR_SIAVASH_EL_AI_BOT/);
  assert.match(elai, /نسخهٔ ۶۴/);
  assert.match(elai, /۱۰۰٪ ترافیک/);
  assert.match(elai, /6bbe1a1/);
  assert.match(elai, /fcc19c4/);
  assert.match(elai, /بدون read-back تازه/);
  assert.doesNotMatch(elai, /هیچ توکن ربات تلگرام پیکربندی نشده|اتصال زندهٔ ربات انجام نشده/);
});

test("studio portfolio separates Gshop as a side project and includes EL_AGENT as a core product", () => {
  const coreStart = studio.indexOf('<section class="section-block" id="projects">');
  const sideStart = studio.indexOf('<section class="section-block side-project-section" id="side-projects">');
  const core = studio.slice(coreStart, sideStart);
  const side = studio.slice(sideStart, studio.indexOf('<section id="resumePrint"', sideStart));
  assert.ok(coreStart >= 0 && sideStart > coreStart);
  assert.deepEqual([...core.matchAll(/data-project="([^"]+)"/g)].map(match => match[1]), ["hub", "site", "telegram", "agent"]);
  assert.match(side, /Gshop/);
  assert.match(side, /پروژه‌های جانبی/);
  assert.match(side, /در شمار چهار محصول اصلی اکوسیستم قرار نمی‌گیرد/);
});

test("responsive drawer is grouped, keyboard-operable and preserves a no-JavaScript navigation fallback", () => {
  for (const token of [
    "مسیرهای اصلی",
    "پژوهش و مهندسی",
    "محیط‌ها و ابزارها",
    "پروفایل و ارتباط",
    "role","dialog","aria-modal","aria-hidden","siteNavScrim","siteNavDrawer",
    "site-nav-group","site-nav-drawer-footer","site-nav-close"
  ]) assert.ok(mainJs.includes(token), "missing navigation contract: " + token);
  assert.match(mainJs, /event\.key==="Escape"/);
  assert.match(mainJs, /event\.key!=="Tab"/);
  assert.match(mainJs, /document\.activeElement===last/);
  assert.match(mainJs, /document\.activeElement===first/);
  assert.match(mainJs, /drawer\.inert=true/);
  assert.match(mainJs, /drawer\.inert=false/);
  assert.match(mainJs, /document\.body\.classList\.add\("site-menu-open"\)/);
  assert.match(mainJs, /document\.documentElement\.classList\.add\("site-navigation-ready"\)/);
  assert.match(css, /\.site-nav-drawer\.is-open/);
  assert.match(css, /\.site-nav-scrim/);
  assert.match(css, /html:not\(\.site-navigation-ready\)/);
  assert.match(css, /@media \(max-width:1060px\)/);
  assert.match(css, /@media \(max-width:720px\)/);
  assert.match(css, /@media \(max-width:380px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /forced-colors:active/);
});

test("project catalog is available offline and the PWA shell version is advanced", () => {
  assert.match(worker, /CACHE_NAME = CACHE_PREFIX \+ "v86"/);
  assert.ok(worker.includes('"./project-catalog.json"'));
  assert.ok(worker.includes('new URL("./projects.html", scopeUrl)'));
  assert.ok(search.items.some(item => item.href === "./studio.html#side-projects"));
  const projectsEntry = search.items.find(item => item.id === "page-projects");
  assert.ok(projectsEntry.description.includes("MR_SIAVASH_EL_AGENT"));
  assert.ok(projectsEntry.description.includes("پروژه‌های جانبی"));
});
