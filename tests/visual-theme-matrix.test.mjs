import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("visual theme picker exposes exactly four named identity families", async () => {
  const picker = await read("assets/js/visual-themes.js");
  for (const id of ["brand", "masculine", "feminine", "neutral"]) {
    assert.ok(picker.includes('id:"' + id + '"'), "missing palette choice: " + id);
  }
  assert.equal((picker.match(/id:"(?:brand|masculine|feminine|neutral)"/g) || []).length, 4);
});

test("each identity family defines both dark and light semantic palettes", async () => {
  const css = await read("assets/css/visual-themes.css");
  for (const id of ["brand", "masculine", "feminine", "neutral"]) {
    assert.ok(css.includes(':root[data-palette="' + id + '"]'), "missing dark palette: " + id);
    assert.ok(css.includes(':root[data-theme="light"][data-palette="' + id + '"]'), "missing light palette: " + id);
  }
});

test("brand identity uses turquoise and neutral identity remains chromatically restrained", async () => {
  const css = await read("assets/css/visual-themes.css");
  const shared = await read("assets/css/site-wide-rebuild.css");
  assert.match(css, /--accent:#56d9d2/);
  assert.match(css, /--accent:#087f7a/);
  assert.match(css, /--accent:#c0cbd4/);
  assert.match(shared, /data-palette="brand"\]\s*\{\s*--site-accent: #56d9d2/);
  assert.match(shared, /data-palette="neutral"\]\s*\{\s*--site-accent: #c0cbd4/);
});

test("legacy palette identifiers migrate to canonical names without losing user choice", async () => {
  const main = await read("assets/js/main.js");
  const picker = await read("assets/js/visual-themes.js");
  for (const [oldId, newId] of [["classic", "brand"], ["boy", "masculine"], ["girl", "feminine"]]) {
    assert.ok(main.includes(oldId + ':"' + newId + '"'));
    assert.ok(picker.includes(oldId + ':"' + newId + '"'));
  }
  assert.match(main, /store\.set\("mrsiavash-palette",root\.dataset\.palette\)/);
});

test("palette and light-dark mode remain independent controls", async () => {
  const main = await read("assets/js/main.js");
  const picker = await read("assets/js/visual-themes.js");
  assert.match(main, /root\.dataset\.theme=light\?"light":"dark"/);
  assert.match(picker, /root\.dataset\.theme==="light"\?"light":"dark"/);
  assert.match(picker, /store\.set\("mrsiavash-palette",palette\)/);
});

test("service worker cache version advances to v100 for the changed theme assets", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v100"/);
  assert.ok(sw.includes('"./assets/css/visual-themes.css"'));
  assert.ok(sw.includes('"./assets/js/visual-themes.js"'));
  assert.ok(sw.includes('"./assets/js/main.js"'));
});
