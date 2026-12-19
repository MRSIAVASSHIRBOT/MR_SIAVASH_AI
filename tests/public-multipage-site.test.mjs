import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const kaliLinux = await read("kali-linux.html");

const [
  index,
  learn,
  projects,
  knowledge,
  contact,
  privacy,
  notFound,
  identity,
  research,
  aiEngineering,
  softwareEngineering,
  cybersecurity,
  lab,
  tools,
  content,
  css,
  js,
  navJs,
  sw,
  publication,
  favicon,
  manifestSource,
  ecosystemStatusJs,
  ecosystemGenerator,
  ecosystemSchema,
  ecosystemFallback,
] = await Promise.all([
  "index.html",
  "learn.html",
  "projects.html",
  "knowledge.html",
  "contact.html",
  "privacy.html",
  "404.html",
  "identity.html",
  "research.html",
  "ai-engineering.html",
  "software-engineering.html",
  "cybersecurity.html",
  "lab.html",
  "tools.html",
  "content.html",
  "assets/css/public-design-system.css",
  "assets/js/main.js",
  "assets/js/site-navigation.js",
  "sw.js",
  "scripts/verify-pages-publication.mjs",
  "favicon.svg",
  "manifest.webmanifest",
  "assets/js/ecosystem-status.js",
  "scripts/generate-hub-public-status.mjs",
  "schemas/ecosystem-public-status.schema.json",
  "ecosystem-status.json",
].map(read));

test("fifteen public pages use Persian RTL semantics and route-appropriate stylesheets", () => {
  for (const [page, html] of [["index.html", index], ["learn.html", learn], ["projects.html", projects], ["knowledge.html", knowledge], ["contact.html", contact], ["privacy.html", privacy], ["404.html", notFound], ["identity.html", identity], ["research.html", research], ["ai-engineering.html", aiEngineering], ["software-engineering.html", softwareEngineering], ["cybersecurity.html", cybersecurity], ["lab.html", lab], ["tools.html", tools], ["content.html", content]]) {
    assert.match(html, /<html lang="fa" dir="rtl">/);
    assert.match(html, /<main id="main"/);
    assert.match(html, /class="skip-link"/);
    if (page === "index.html") {
      assert.match(html, /assets\/css\/public-design-system\.css/);
      assert.doesNotMatch(html, /assets\/css\/style\.css/);
    } else {
      assert.match(html, /assets\/css\/style\.css/);
    }
    if (["tools.html", "content.html", "json-workbench.html"].includes(page)) {
      assert.ok(html.includes("./assets/css/public-design-system.css"), "missing shared public visual stylesheet");
      assert.doesNotMatch(html, /site-visual-system\.css|site-visual-compact\.css/);
    } else {
      assert.ok(html.includes("./assets/css/public-design-system.css"), "missing canonical visual system stylesheet");
    }
    assert.match(html, /assets\/js\/main\.js/);
    assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
  }
  assert.match(index, /کنجکاوی را جدی بگیر/);
  assert.match(index, /مسیرهای آموزشی/);
  assert.match(index, /یک قدم کوچک انتخاب کن/);
  assert.match(privacy, /حریم خصوصی/);
  assert.match(content, /id="contentList"/);
  assert.match(content, /id="contentArticleBody"/);
});

test("public homepage links to the Access-protected Fraso owner studio without exposing credentials", () => {
  assert.ok(index.includes("https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/admin#fraso"));
  assert.match(index, /استودیوی خصوصی مالک فراسو/);
  assert.doesNotMatch(index, /ELAI_FRASO_BRIDGE_SECRET|CHATGPT_BRIDGE_SECRET|X-ELAI-Bridge-Key/);
});

test("public routes expose the expected primary navigation destinations", () => {
  for (const [html, expectedLinks] of [
    [index, 6],
    [learn, 5],
    [projects, 5],
    [knowledge, 5],
    [contact, 5],
    [privacy, 5],
    [notFound, 5],
    [identity, 5],
    [research, 5],
    [aiEngineering, 5],
    [softwareEngineering, 5],
    [cybersecurity, 5],
    [lab, 5],
    [tools, 5],
    [content, 5]
  ]) {
    const nav = html.match(/<nav class="main-nav"[\s\S]*?<\/nav>/)?.[0] || "";
    assert.equal((nav.match(/class="nav-link"/g) || []).length, expectedLinks);
    assert.ok(navJs.includes("./privacy.html"), "secondary privacy route remains in grouped navigation");
    assert.doesNotMatch(nav, /ادمین|مدیریت|داشبورد|نسخه توسعه|بررسی اتصال/);
  }
});

test("progress, theme, search, keyboard and reduced motion remain implemented", () => {
  assert.match(js, /mrsiavash-theme/);
  assert.match(js, /mrsiavash-progress-/);
  assert.match(js, /IntersectionObserver/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(navJs, /event\.key==="Escape"/);
  assert.match(js, /navigator\.serviceWorker\.register\("\.\/sw\.js"/);
  assert.match(learn, /data-progress-group="python"/);
  assert.match(js, /done===0\?"شروع نشده"/);
  assert.doesNotMatch(learn, /۰٪|۰ از ۶ مرحله/);
  assert.match(knowledge, /id="knowledgeSearch"/);
  assert.match(knowledge, /<details class="article"/);
});

test("active public design tokens and responsive controls use the graphite mineral-blue identity", () => {
  const normalizedCss = css.replace(/\s+/g, "");
  for (const token of [
    "--bg:#111820",
    "--surface:#102630",
    "--surface-2:#22313f",
    "--line:rgba(195,209,224,.15)",
    "--text:#eaf5f7",
    "--muted:#b7c3cf",
    "--accent:#42c8d8",
    "--accent-strong:#91edf2",
    "--copper:#70dce7",
  ]) assert.ok(normalizedCss.includes(token), token);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\s*\(\s*max-width:\s*720px\s*\)/);
  assert.match(css, /min-height:\s*45px/);
});

test("service worker v95 precaches all active public pages and privacy assets", () => {
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v109"/);
  assert.ok(sw.includes('"./assets/css/visual-themes.css"'));
  assert.ok(sw.includes('"./assets/js/visual-themes.js"'));
  for (const path of [
    "learn.html",
    "projects.html",
    "knowledge.html",
    "contact.html",
    "404.html",
    "identity.html",
    "research.html",
    "ai-engineering.html",
    "software-engineering.html",
    "cybersecurity.html",
    "lab.html",
    "tools.html",
    "assets/css/tools.css",
    "assets/js/tools.js",
    "privacy.html",
    "identity.html",
    "research.html",
    "ai-engineering.html",
    "software-engineering.html",
    "cybersecurity.html",
    "lab.html",
    "tools.html",
    "assets/css/tools.css",
    "assets/js/tools.js",
    "favicon.svg",
    "assets/css/style.css",
    "assets/css/public-design-system.css",
    "assets/css/site-visual-system.css",
    "assets/css/site-visual-compact.css",
    "assets/css/workspace-visual-system.css",
    "assets/css/privacy.css",
    "assets/js/main.js",
  ]) assert.ok(sw.includes(path), path);
});

test("public pages do not expose internal admin controls or placeholders", () => {
  for (const html of [index, learn, projects, knowledge, contact, privacy, notFound, identity, research, aiEngineering, softwareEngineering, cybersecurity, lab, tools, content]) {
    assert.doesNotMatch(html, /admin-support|پنل مدیریت|نسخه توسعه|در حال بررسی اتصال|فهرست ماژول‌ها در دسترس نیست/);
  }
});

test("published-content verification covers every public route and shared asset", () => {
  for (const path of [
    "index.html",
    "learn.html",
    "projects.html",
    "knowledge.html",
    "contact.html",
    "404.html",
    "privacy.html",
    "favicon.svg",
    "manifest.webmanifest",
    "assets/css/style.css","assets/css/public-design-system.css","assets/css/site-visual-system.css","assets/css/site-visual-compact.css","assets/css/workspace-visual-system.css",
    "assets/css/privacy.css",
    "assets/js/main.js",
    "project-catalog.json",
    "content.html",
    "assets/css/content.css",
    "assets/js/content.js",
  ]) assert.ok(publication.includes('"' + path + '"'), path);
});

test("PWA manifest opens the active homepage with Persian RTL metadata", () => {
  const manifest = JSON.parse(manifestSource);
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.lang, "fa");
  assert.equal(manifest.dir, "rtl");
  assert.equal(manifest.theme_color, "#111820");
  assert.equal(manifest.background_color, "#111820");
});

test("learning paths link to practical courses and use inline SVG icons", () => {
  assert.match(learn, /href="\.\/python\.html"/);
  assert.match(learn, /href="\.\/academy\.html"/);
  assert.match(index, /<svg width="24" height="24"/);
  assert.match(contact, /<svg width="24" height="24"/);
  assert.match(favicon, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
});


test("projects page exposes a bounded four-product GitHub status dashboard without runtime claims", () => {
  assert.match(projects, /data-ecosystem-status/);
  assert.match(projects, /id="ecosystemStatusGrid"/);
  assert.match(projects, /assets\/js\/ecosystem-status\.js/);
  assert.match(projects, /وضعیت چهار مخزن/);
  assert.match(projects, /این پنل سلامت اجرای زنده/);
  assert.match(ecosystemStatusJs, /mr-siavash-ecosystem-public-status/);
  assert.ok(ecosystemStatusJs.includes("data.version !== 2"));
  assert.match(ecosystemStatusJs, /id: "agent"/);
  assert.ok(ecosystemStatusJs.includes("MRSIAVASSHIRBOT/MR_SIAVASH_EL_AGENT"));
  assert.ok(ecosystemStatusJs.includes('new Intl.NumberFormat("fa-IR").format(PROJECTS.length)'));
  assert.match(ecosystemStatusJs, /not_connected/);
  assert.match(ecosystemStatusJs, /credentials:\s*"same-origin"/);
  assert.doesNotMatch(ecosystemStatusJs, /innerHTML|insertAdjacentHTML/);
  assert.match(ecosystemGenerator, /buildEcosystemPublicStatus/);
  assert.match(ecosystemGenerator, /MRSIAVASSHIRBOT\/MR_SIAVASH_EL_AI/);
  assert.match(ecosystemGenerator, /MRSIAVASSHIRBOT\/MR_SIAVASH_EL_AGENT/);
  assert.match(ecosystemSchema, /mr-siavash-ecosystem-public-status/);
  const fallback = JSON.parse(ecosystemFallback);
  assert.equal(fallback.schema, "mr-siavash-ecosystem-public-status");
  assert.equal(fallback.version, 2);
  assert.equal(fallback.projects.length, 4);
  assert.deepEqual(new Set(fallback.projects.map(item => item.id)), new Set(["site", "agent", "hub", "telegram"]));
  assert.deepEqual(new Set(fallback.projects.map(item => item.name)), new Set([
    "MR_SIAVASH_AI", "MR_SIAVASH_EL_AGENT", "MR_SIAVASH_HUB_AI", "MR_SIAVASH_EL_AI",
  ]));
  assert.ok(fallback.projects.every(item => item.runtime.state === "not_connected"));
});


test("Kali Linux course is a standalone Persian defensive-learning route", () => {
  assert.match(kaliLinux, /<html lang="fa" dir="rtl">/);
  assert.match(kaliLinux, /<title>کالی لینوکس و امنیت دفاعی \| فراسو<\/title>/);
  assert.match(kaliLinux, /kali-linux\.html/);
  assert.match(kaliLinux, /class="course-notice"/);
  assert.match(kaliLinux, /faraso_kali_course_progress_v1/);
  assert.match(kaliLinux, /o\.textContent = res\.out/);
  assert.doesNotMatch(kaliLinux, /o\.innerHTML\s*=\s*res\.out/);
  assert.equal((kaliLinux.match(/title:"فصل/g) || []).length, 8);
  assert.equal((kaliLinux.match(/id:"\d+-\d+"/g) || []).length, 43);
  assert.ok(kaliLinux.includes("127.0.0.1"));
  assert.ok(kaliLinux.includes("بازگشت به فراسو"));
});
