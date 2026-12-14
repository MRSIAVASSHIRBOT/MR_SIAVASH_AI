import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

const ROUTES = [
  "index.html", "identity.html", "learn.html", "projects.html", "knowledge.html", "admin-support.html",
  "contact.html", "studio.html", "academy.html", "python.html", "subtitle-studio.html",
  "research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html",
  "lab.html", "privacy.html", "tools.html", "json-workbench.html", "content.html",
  "agent.html", "site-map.html", "ai-workspace.html", "legacy-app.html",
  "academy-content-studio.html", "404.html"
];

const THEME_ROUTES = [
  "academy.html", "studio.html", "subtitle-studio.html",
  "legacy-app.html", "academy-content-studio.html", "admin-support.html"
];

test("site-wide design system defines one turquoise graphite palette for dark and light modes", async () => {
  const css = await read("assets/css/site-wide-design.css");
  assert.match(css, /--bg:\s*#08171d/);
  assert.match(css, /--surface:\s*#122b34/);
  assert.match(css, /--text:\s*#edf8f7/);
  assert.match(css, /--accent:\s*#50d5c7/);
  assert.match(css, /--accent-strong:\s*#91eee2/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /--bg:\s*#eef7f6/);
  assert.match(css, /--accent:\s*#087f79/);
  assert.match(css, /--ds-color/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /forced-colors:\s*active/);
});

test("every public and application route loads the site-wide stylesheet last", async () => {
  for (const route of ROUTES) {
    const html = await read(route);
    const link = '<link rel="stylesheet" href="./assets/css/site-wide-design.css">';
    const position = html.lastIndexOf(link);
    assert.ok(position >= 0, route + " is missing the site-wide design stylesheet");
    assert.ok(position < html.indexOf("</head>"), route + " loads the design layer outside the document head");
    const themeColor = html.match(/<meta[^>]*name="theme-color"[^>]*>/i)?.[0] || "";
    assert.match(themeColor, /content="#08171d"/, route + " must start with the unified browser theme color");
    const stylePositions = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(match => match.index);
    assert.equal(position, stylePositions.at(-1), route + " must load the shared design layer after its route styles");
  }
});

test("independent route families receive an accessible dark/light theme control", async () => {
  const theme = await read("assets/js/route-theme.js");
  assert.match(theme, /mrsiavash-theme/);
  assert.match(theme, /mrsiavash-palette/);
  assert.match(theme, /visual-themes\\.css/);
  assert.match(theme, /dataset\\.palette/);
  assert.match(theme, /localStorage/);
  assert.match(theme, /setAttribute\("aria-pressed"/);
  assert.match(theme, /setAttribute\("aria-label"/);
  assert.match(theme, /prefers|dark/);
  for (const route of THEME_ROUTES) {
    const html = await read(route);
    assert.match(html, /src="\.\/assets\/js\/route-theme\.js"/, route + " is missing its route theme controller");
  }
});

test("the offline shell precaches both site-wide design assets and advances to v95", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v95"/);
  assert.ok(sw.includes('"./assets/css/site-wide-design.css"'));
  assert.ok(sw.includes('"./admin-support.html"'));
  assert.ok(sw.includes('"./assets/js/route-theme.js"'));
});

test("responsive browser audit checks heading and lead-text clipping across route families", async () => {
  const audit = await read("scripts/site-accessibility-e2e.cjs");
  assert.match(audit, /criticalTextClips/);
  assert.match(audit, /dark.light controls/);
  assert.match(audit, /route-theme-toggle/);
  assert.match(audit, /main h1, \.hero h1/);
  assert.match(audit, /range\.getClientRects/);
  assert.match(audit, /critical heading or lead text is clipped/);
  assert.match(audit, /width: 320, height: 640/);
  assert.match(audit, /width: 1440, height: 900/);
});
