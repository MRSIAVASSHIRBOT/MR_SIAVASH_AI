import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("Academy loads its route-specific visual repair after conflicting legacy styles", async () => {
  const html = await read("academy.html");
  const shared = html.indexOf('./assets/css/site-wide-rebuild.css');
  const repair = html.indexOf('./assets/css/academy-visual-fix.css');
  const themeMatrix = html.indexOf('./assets/css/route-theme-matrix.css');
  const routeNavigation = html.indexOf('./assets/css/route-navigation.css');
  assert.ok(shared >= 0 && repair > shared && themeMatrix > repair && routeNavigation > themeMatrix, "Academy repair and theme matrix must load after shared editorial layers");
});

test("Academy mobile header and learning surfaces use readable dark semantic tokens", async () => {
  const css = await read("assets/css/academy-visual-fix.css");
  for (const selector of [
    'body[data-route-family="academy"] .topbar',
    'body[data-route-family="academy"] .academy-toolbar',
    'body[data-route-family="academy"] .academy-dashboard',
    'body[data-route-family="academy"] .academy-dashboard-metric',
    'body[data-route-family="academy"] .academy-search'
  ]) assert.ok(css.includes(selector), "missing Academy visual rule: " + selector);
  assert.match(css, /--ac-text:#edf4f7/);
  assert.match(css, /--ac-muted:#b7c5cf/);
  assert.match(css, /--ac-accent:#56d9d2/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});

test("Academy repair retains a readable light-mode fallback", async () => {
  const css = await read("assets/css/academy-visual-fix.css");
  assert.match(css, /:root\[data-theme="light"\] body\[data-route-family="academy"\]/);
  assert.match(css, /--ac-text:#1b3037/);
  assert.match(css, /--ac-muted:#52666d/);
});

test("service worker precaches Academy repair and advances cache version", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v105"/);
  assert.ok(sw.includes('"./assets/css/academy-visual-fix.css"'));
  assert.ok(sw.includes('"./assets/css/route-theme-matrix.css"'));
  assert.ok(sw.includes('"./assets/js/route-theme-mode.js"'));
});
