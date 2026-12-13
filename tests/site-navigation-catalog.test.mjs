import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [home, projects, identity, studio, mainJs, navJs, css, navCss, catalogJs, catalogCss, worker, catalogText, searchText] = await Promise.all([
  read("index.html"),
  read("projects.html"),
  read("identity.html"),
  read("studio.html"),
  read("assets/js/main.js"),
  read("assets/js/site-navigation.js"),
  read("assets/css/public-design-system.css"),
  read("assets/css/site-navigation.css"),
  read("assets/js/project-catalog.js"),
  read("assets/css/project-catalog.css"),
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
    assert.ok(html.includes("3418f20"), name + " does not show the latest verified EL_AI main commit");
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
  assert.equal(telegram.evidence.short_sha, "3418f20");
  assert.match(telegram.runtime_note, /Worker تولیدی نسخهٔ ۶۴/);
  assert.match(telegram.runtime_note, /لزوماً روی Production منتشر نشده‌اند/);
  assert.match(catalog.projects.find(item => item.id === "hub").runtime_note, /local-first/);
  assert.match(catalog.projects.find(item => item.id === "agent").runtime_note, /پذیرش فیزیکی Windows/);
});

test("project catalog uses a bounded same-origin loader and text-only DOM updates", () => {
  assert.ok(mainJs.includes('script.src="./assets/js/project-catalog.js"'));
  assert.ok(catalogJs.includes("function projectCatalog()"));
  assert.ok(catalogJs.includes('fetch("./project-catalog.json"'));
  assert.ok(catalogJs.includes('credentials:"same-origin"'));
  assert.ok(catalogJs.includes('cache:"no-cache"'));
  assert.ok(catalogJs.includes("24*1024"));
  assert.ok(catalogJs.includes("textContent=item.summary"));
  assert.ok(catalogJs.includes("textContent=item.runtime_note"));
  assert.ok(catalogJs.includes('new Set(["site","hub","telegram","agent"])'));
  assert.ok(catalogJs.includes('style.href="./assets/css/project-catalog.css"'));
  assert.ok(!catalogJs.includes("innerHTML"));
  assert.ok(!catalogJs.includes("insertAdjacentHTML"));
});

test("homepage and projects page keep clear fallback status, summary and evidence text without JavaScript", () => {
  for (const html of [home, projects, identity]) {
    for (const id of ids) {
      assert.ok(html.includes('data-project-status="' + id + '"'));
      assert.ok(html.includes('data-project-summary="' + id + '"'));
      assert.ok(html.includes('data-project-evidence="' + id + '"'));
    }
  }
  assert.ok(home.includes("چهار محصول اصلی"));
  assert.ok(home.includes("Gshop و سایر کارهای مستقل"));
  assert.ok(projects.includes("وضعیت‌ها و شواهد در کاتالوگ مشترک"));
  assert.ok(projects.includes("این پنل سلامت اجرای زنده"));
});

test("EL_AI portfolio wording distinguishes active bot from last verified deployed Worker source", () => {
  const sectionStart = studio.indexOf('data-project="telegram"');
  const sectionEnd = studio.indexOf("</article>", sectionStart);
  const elai = studio.slice(sectionStart, sectionEnd);
  assert.ok(elai.includes("@MR_SIAVASH_EL_AI_BOT"));
  assert.ok(elai.includes("نسخهٔ ۶۴"));
  assert.ok(elai.includes("۱۰۰٪ ترافیک"));
  assert.ok(elai.includes("6bbe1a1"));
  assert.ok(elai.includes("3418f20"));
  assert.ok(elai.includes("بدون read-back تازه"));
  assert.ok(!elai.includes("هیچ توکن ربات تلگرام پیکربندی نشده"));
  assert.ok(!elai.includes("اتصال زندهٔ ربات انجام نشده"));
});

test("studio portfolio separates Gshop as a side project and includes EL_AGENT as a core product", () => {
  const coreStart = studio.indexOf('<section class="section-block" id="projects">');
  const sideStart = studio.indexOf('<section class="section-block side-project-section" id="side-projects">');
  const core = studio.slice(coreStart, sideStart);
  const side = studio.slice(sideStart, studio.indexOf('<section id="resumePrint"', sideStart));
  assert.ok(coreStart >= 0 && sideStart > coreStart);
  assert.deepEqual([...core.matchAll(/data-project="([^"]+)"/g)].map(match => match[1]), ["hub", "site", "telegram", "agent"]);
  assert.ok(!core.includes("Gshop"));
  assert.ok(side.includes("Gshop"));
  assert.ok(side.includes("پروژه‌های جانبی"));
  assert.ok(side.includes("در شمار چهار محصول اصلی اکوسیستم قرار نمی‌گیرد"));
});

test("responsive drawer is grouped, keyboard-operable and progressively enhanced", () => {
  for (const token of ["مسیرهای اصلی","پژوهش و مهندسی","محیط‌ها و ابزارها","پروفایل و ارتباط",
    "role","dialog","aria-modal","aria-hidden","siteNavScrim","siteNavDrawer",
    "site-nav-group","site-nav-drawer-footer","site-nav-close"]) {
    assert.ok(navJs.includes(token), "missing navigation contract: " + token);
  }
  assert.ok(mainJs.includes('script.src="./assets/js/site-navigation.js"'));
  assert.ok(mainJs.includes("if(initialized)return"));
  assert.ok(navJs.includes("const $=(selector,root=document)=>root.querySelector(selector);"));
  assert.ok(navJs.includes("window.initSiteNavigation=navigation;"));
  const groupOrder = ["مسیرهای اصلی","محیط‌ها و ابزارها","پژوهش و مهندسی","پروفایل و ارتباط"]
    .map(title => navJs.indexOf('title:"' + title + '"'));
  assert.ok(groupOrder.every(index => index >= 0), "all navigation groups must exist");
  assert.deepEqual(groupOrder, [...groupOrder].sort((a,b) => a-b), "navigation groups follow the visitor journey");
  assert.ok(mainJs.includes("void load()"), "shared navigation initializes before the first tap");
  assert.ok(mainJs.includes('document.head.append(link)'), "navigation CSS starts loading immediately");
  assert.ok(mainJs.includes('document.head.append(script)'), "navigation JS starts loading immediately");
  assert.doesNotMatch(mainJs, /toggle\.addEventListener\("(?:pointerenter|focus)"/, "hover and focus must not be required to initialize navigation");
  assert.ok(mainJs.includes("site-navigation-loading"));

  assert.ok(!navJs.includes("window.initSiteNavigation();"));
  assert.ok(navJs.includes('event.key==="Escape"'));
  assert.ok(navJs.includes('event.key!=="Tab"'));
  assert.ok(navJs.includes("document.activeElement===last"));
  assert.ok(navJs.includes("document.activeElement===first"));
  assert.ok(navJs.includes("drawer.inert=true"));
  assert.ok(navJs.includes("drawer.inert=false"));
  assert.ok(navJs.includes('document.body.classList.add("site-menu-open")'));
  assert.ok(navJs.includes('document.documentElement.classList.add("site-navigation-ready")'));
  assert.ok(navCss.includes(".site-nav-drawer.is-open"));
  assert.ok(navCss.includes(".site-nav-scrim"));
  assert.ok(navCss.includes("prefers-reduced-motion:reduce"));
  assert.ok(navCss.includes("forced-colors:active"));
  assert.ok(navCss.includes("@media (max-width:1060px)"));
  assert.ok(navCss.includes("@media (max-width:720px)"));
  assert.ok(navCss.includes("@media (max-width:380px)"));
  assert.ok(css.includes("html:not(.site-navigation-ready)"));
  assert.ok(navCss.includes("overscroll-behavior-inline:contain"));
  assert.ok(navCss.includes("html.site-navigation-loading"));
  assert.ok(mainJs.includes("void load()"));
  assert.ok(mainJs.includes("site-navigation-loading"));
  assert.ok(navCss.includes("html.site-navigation-ready body[data-page] .menu-toggle"));
});

test("all deferred navigation and catalog assets are included in offline shell v92", () => {
  assert.ok(worker.includes('CACHE_NAME = CACHE_PREFIX + "v92"'));
  for (const asset of [
    "./project-catalog.json",
    "./assets/js/site-navigation.js",
    "./assets/js/project-catalog.js",
    "./assets/css/site-navigation.css",
    "./assets/css/project-catalog.css"
  ]) assert.ok(worker.includes('"' + asset + '"'), "missing offline asset " + asset);
  assert.ok(search.items.some(item => item.href === "./studio.html#side-projects"));
  const projectsEntry = search.items.find(item => item.id === "page-projects");
  assert.ok(projectsEntry.description.includes("MR_SIAVASH_EL_AGENT"));
  assert.ok(projectsEntry.description.includes("پروژه‌های جانبی"));
});
