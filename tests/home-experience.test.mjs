import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../assets/css/public-design-system.css", import.meta.url), "utf8");
const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const themeJs = await readFile(new URL("../assets/js/visual-themes.js", import.meta.url), "utf8");
const themeCss = await readFile(new URL("../assets/css/visual-themes.css", import.meta.url), "utf8");
test("homepage uses the same self-contained site visual system as public routes", () => {
  assert.match(html, /href="\.\/assets\/css\/public-design-system\.css"/);
  assert.doesNotMatch(html, /home-experience\.css|design-tokens\.css|assets\/css\/style\.css/);
  assert.match(html, /class="hero-signals"/);
  assert.match(html, /class="home-principles"/);
  assert.match(html, /class="hero-map field-sheet-steps"/);
  assert.match(html, /class="section home-projects"/);
  assert.match(css, /body\[data-page\]/);
  assert.match(css, /body\[data-page="home"\]/);
  assert.match(css, /map-center/);
});
test("site visual system has dark and light graphite palettes with a restrained green accent", () => {
  assert.match(css, /--bg:\s*#111820/);
  assert.match(css, /--surface:\s*#192532/);
  assert.match(css, /--accent:\s*#82b99a/);
  assert.match(css, /--copper:\s*#82b99a/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /--bg:\s*#f1eee8/);
});
test("site visual system respects reduced motion, focus and high contrast settings", () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /forced-colors:\s*active/);
  assert.match(css, /focus-visible/);
  assert.match(css, /transition-duration:\s*\.01ms/);
});
test("both visual layers are included in offline shell v92", () => {
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v92"/);
  assert.match(sw, /"\.\/assets\/css\/site-visual-system\.css"/);
  assert.match(sw, /"\.\/assets\/css\/visual-themes\.css"/);
  assert.match(sw, /"\.\/assets\/js\/visual-themes\.js"/);
  assert.match(sw, /"\.\/assets\/css\/workspace-visual-system\.css"/);
  assert.match(sw, /"\.\/assets\/css\/site-visual-compact\.css"/);
  assert.doesNotMatch(sw, /home-experience\.css/);
});
test("homepage keeps Persian RTL identity and introduces no remote CSS dependencies", () => {
  assert.match(html, /Vazirmatn/);
  assert.match(html, /lang="fa" dir="rtl"/);
  assert.doesNotMatch(css, /@import|url\(\s*https?:/i);
});

test("visual theme picker offers three saved palettes and two custom light/dark designs", () => {
  assert.match(themeJs, /mrsiavash-palette/);
  assert.match(themeJs, /visualThemePicker/);
  assert.match(themeJs, /dataset\.themeChoice/);
  for (const id of ["classic", "boy", "girl"]) {
    assert.ok(themeJs.includes('id:"' + id + '"'), "missing theme option: " + id);
  }
  assert.match(themeCss, /:root\[data-palette="boy"\]/);
  assert.match(themeCss, /:root\[data-palette="girl"\]/);
  assert.match(themeCss, /:root\[data-theme="light"\]\[data-palette="boy"\]/);
  assert.match(themeCss, /:root\[data-theme="light"\]\[data-palette="girl"\]/);
  assert.match(themeCss, /visual-theme-option\[aria-pressed="true"\]/);
  assert.match(themeCss, /@media\(max-width:560px\)/);
  assert.ok(themeCss.includes("inset-inline-start:0"));
  assert.ok(!themeCss.includes("inset-inline-end:-78px"));
  assert.ok(!themeCss.includes("inset-inline-end:-70px"));
  assert.ok(themeCss.includes("max-height:min(72dvh,430px)"));
});
