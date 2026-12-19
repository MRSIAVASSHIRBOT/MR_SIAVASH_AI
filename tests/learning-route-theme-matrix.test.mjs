import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("Academy and Python both load the shared four-family theme controller", async () => {
  for (const page of ["academy.html", "python.html"]) {
    const html = await read(page);
    assert.match(html, /route-theme-matrix\.css/);
    assert.match(html, /route-theme-mode\.js/);
    assert.match(html, /visual-themes\.js/);
    assert.match(html, /data-route-family=/);
    assert.match(html, /id="themeToggle"/);
  }
});

test("shared palette picker supports the independent learning header shell", async () => {
  const js = await read("assets/js/visual-themes.js");
  const css = await read("assets/css/visual-themes.css");
  assert.match(js, /\.header-actions, \.topbar-actions/);
  for (const family of ["brand", "masculine", "feminine", "neutral"]) {
    assert.ok(js.includes('id:"' + family + '"'));
    assert.ok(css.includes("visual-theme-swatch--" + family));
  }
  assert.match(css, /body\[data-route-family="academy"\]/);
  assert.match(css, /body\[data-route-family="python"\]/);
  assert.match(css, /visual-theme-picker:not\(\[open\]\).*visual-theme-menu\{display:none\}/);
  const routeCss = await read("assets/css/route-theme-matrix.css");
  assert.match(routeCss, /inset-inline-start:0!important;inset-inline-end:auto!important/);
});

test("Academy and Python define all eight palette and mode combinations", async () => {
  const css = await read("assets/css/route-theme-matrix.css");
  for (const family of ["brand", "masculine", "feminine", "neutral"]) {
    assert.ok(css.includes(':root[data-palette="' + family + '"] body[data-route-family="academy"]'));
    assert.ok(css.includes(':root[data-theme="light"][data-palette="' + family + '"] body[data-route-family="academy"]'));
    assert.ok(css.includes(':root[data-palette="' + family + '"] body[data-route-family="python"]'));
    assert.ok(css.includes(':root[data-theme="light"][data-palette="' + family + '"] body[data-route-family="python"]'));
  }
  assert.match(css, /--ac-accent:#56d9d2/);
  assert.match(css, /--py-accent:#50d5c7/);
  assert.match(css, /prefers-reduced-motion|visual-theme-menu/);
});

test("shared mode controller preserves local preference and updates accessible controls", async () => {
  const js = await read("assets/js/route-theme-mode.js");
  assert.match(js, /mrsiavash-theme/);
  assert.match(js, /root\.dataset\.theme=light\?"light":"dark"/);
  assert.match(js, /aria-pressed/);
  assert.match(js, /aria-label/);
  assert.match(js, /addEventListener\("storage"/);
});

test("offline shell precaches both shared learning theme assets in v109", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v109"/);
  assert.ok(sw.includes('"./assets/css/route-theme-matrix.css"'));
  assert.ok(sw.includes('"./assets/js/route-theme-mode.js"'));
});
