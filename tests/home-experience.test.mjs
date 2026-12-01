import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../assets/css/home-experience.css", import.meta.url), "utf8");
const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("homepage loads its separate editorial motion layer", () => {
  assert.match(html, /href="\.\/assets\/css\/home-experience\.css"/);
  assert.match(html, /class="hero-signals"/);
  assert.match(html, /class="home-principles"/);
  assert.match(html, /aria-label="روش یادگیری"/);
});

test("homepage palette is isolated from other route families", () => {
  assert.match(css, /body\[data-page="home"\]/);
  assert.match(css, /:root\[data-theme="light"\] body\[data-page="home"\]/);
  assert.doesNotMatch(css, /(^|\n)\s*(?:body|html|\.card|\.button)\s*\{/);
});

test("homepage motion has reduced-motion and forced-colors fallbacks", () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /animation:\s*none\s*!important/);
  assert.match(css, /@media\s*\(forced-colors:\s*active\)/);
});

test("homepage stylesheet is part of the versioned offline shell", () => {
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v79"/);
  assert.match(sw, /"\.\/assets\/css\/home-experience\.css"/);
});

test("homepage visual layer does not add remote assets or external scripts", () => {
  assert.doesNotMatch(css, /@import|url\(\s*https?:/i);
  assert.match(html, /Vazirmatn/);
  assert.match(html, /lang="fa" dir="rtl"/);
});
