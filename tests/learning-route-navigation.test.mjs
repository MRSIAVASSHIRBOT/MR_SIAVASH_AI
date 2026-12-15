import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("Academy and Python load the shared navigation assets in their independent shells", async () => {
  for (const page of ["academy.html", "python.html"]) {
    const html = await read(page);
    assert.match(html, /route-navigation\.css/);
    assert.match(html, /site-navigation\.js/);
    assert.match(html, /route-navigation-bootstrap\.js/);
    assert.match(html, /data-route-family=/);
  }
});

test("shared navigation adapts to topbar headers and marks the active learning route", async () => {
  const js = await read("assets/js/site-navigation.js");
  assert.match(js, /\.site-header, \.topbar/);
  assert.match(js, /\.header-actions, \.topbar-actions/);
  assert.match(js, /dataset\.routeFamily/);
  assert.match(js, /\["آکادمی یادگیری","\.\/academy\.html","academy"\]/);
  assert.match(js, /\["دوره Python","\.\/python\.html","python"\]/);
  assert.match(js, /aria-current/);
  assert.match(js, /aria-modal/);
  assert.match(js, /focusable/);
});

test("independent learning shell bootstrap connects the menu button to the accessible drawer", async () => {
  const js = await read("assets/js/route-navigation-bootstrap.js");
  assert.match(js, /initSiteNavigation\(\)/);
  assert.match(js, /addEventListener\("click"/);
  assert.match(js, /openSiteNavigation/);
  assert.match(js, /closeSiteNavigation/);
});

test("route navigation styling includes desktop navigation, mobile drawer and reduced motion", async () => {
  const css = await read("assets/css/route-navigation.css");
  assert.match(css, /#mainNav/);
  assert.match(css, /\.site-nav-drawer\.is-open/);
  assert.match(css, /@media\(max-width:1060px\)/);
  assert.match(css, /@media\(max-width:390px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /forced-colors:active/);
});

test("offline shell precaches shared learning navigation in v105", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v105"/);
  assert.ok(sw.includes('"./assets/css/route-navigation.css"'));
  assert.ok(sw.includes('"./assets/js/route-navigation-bootstrap.js"'));
});
