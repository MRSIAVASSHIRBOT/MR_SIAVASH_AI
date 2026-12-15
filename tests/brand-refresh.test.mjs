import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../brand-refresh.css", import.meta.url), "utf8");
const editorial = await readFile(new URL("../editorial-rebuild.css", import.meta.url), "utf8");
const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("legacy editorial palette remains graphite and blue", () => {
  for (const token of ["--bg:#0b1018", "--surface:#151f2c", "--text:#edf2f8", "--experience-accent:#83b4ff", "--amber:#d8a879"]) {
    assert.ok(css.includes(token), `missing palette token: ${token}`);
  }
  assert.match(css, /body\{[^}]*background:[^}]*#0b1018/s);
});

test("interactive route styles are explicit and Python Academy is isolated from legacy global layers", async () => {
  for (const file of ["legacy-app.html", "studio.html", "academy.html", "subtitle-studio.html", "admin-support.html", "academy-content-studio.html"]) {
    const html = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    const stylesheets = [...html.matchAll(/<link[^>]+href="[^"]+\.css"[^>]*>/g)].map(match => match[0]);
    if (file !== "admin-support.html") {
      if (file === "academy.html") assert.ok(stylesheets.at(-1)?.includes("route-navigation.css"), file + ": Academy visual repair must load last");
      else assert.ok(stylesheets.at(-1)?.includes("site-wide-rebuild.css"), file + ": unified visual layer must load last");
      assert.ok(stylesheets.some(item => item.includes("workspace-visual-system.css")), file + ": workspace visual layer must remain loaded");
    } else {
      assert.ok(stylesheets.at(-1)?.includes("workspace-visual-system.css"), file + ": admin workspace visual layer must load last");
    }
  }
  const python = await readFile(new URL("../python.html", import.meta.url), "utf8");
  const pythonStyles = [...python.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(pythonStyles, ["./python-course.css", "./assets/css/route-theme-matrix.css", "./assets/css/route-navigation.css"]);
  assert.doesNotMatch(python, /experience\.css|studio\.css|brand-refresh\.css|editorial-rebuild\.css|workspace-visual-system\.css/);
  const privacy = await readFile(new URL("../privacy.html", import.meta.url), "utf8");
  const privacyStyles = [...privacy.matchAll(/<link[^>]+href="[^"]+\.css"[^>]*>/g)].map(match => match[0]);
  assert.ok(privacyStyles.at(-1)?.includes("site-wide-rebuild.css"));
  assert.ok(privacyStyles.some(item => item.includes("public-design-system.css")));
  assert.ok(privacy.includes("./assets/css/privacy.css"));
});

test("shared design system preserves mobile, reduced-motion, focus and forced-colors support", () => {
  assert.match(css, /@media\(max-width:480px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /@media\(forced-colors:active\)/);
});

test("offline shell precaches the shared stylesheet and advances to cache v105", () => {
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v105"/);
  assert.match(sw, /"\.\/brand-refresh\.css"/);
  assert.match(sw, /"\.\/editorial-rebuild\.css"/);
});


test("global favicon and 404 route use the graphite and restrained green identity", async () => {
  const favicon = await readFile(new URL("../favicon.svg", import.meta.url), "utf8");
  const notFound = await readFile(new URL("../404.html", import.meta.url), "utf8");
  assert.match(favicon, /fill="#111820"/);
  assert.match(favicon, /fill="#edf1f4"/);
  assert.match(favicon, /stroke="#82b99a"/);
  assert.match(notFound, /name="theme-color" content="#111820"/);
  assert.match(notFound, /href="\.\/privacy\.html">حریم خصوصی<\/a>/);
});

test("all page families use the graphite browser chrome with restrained green accent", async () => {
  const manifest = JSON.parse(await readFile(new URL("../manifest.webmanifest", import.meta.url), "utf8"));
  assert.equal(manifest.theme_color, "#111820");
  assert.equal(manifest.background_color, "#111820");
  for (const file of ["index.html", "404.html", "privacy.html", "studio.html", "academy.html", "python.html", "subtitle-studio.html", "admin-support.html", "academy-content-studio.html"]) {
    const html = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(html, /<meta\s+name="theme-color"\s+content="#111820"/i);
    assert.match(html, /<meta\s+name="color-scheme"\s+content="dark light"/i);
  }
});

test("legacy support, practice and portfolio surfaces use the shared neutral component system", () => {
  for (const selector of [
    ".support-launcher{",
    ".search-dialog,.support-dialog{",
    ".python-page .practice-lab,",
    ".admin-status{",
    ".academy-practice,.academy-tutor",
    ".resource-card,.snippet-panel",
    ".hub-status-grid>div{"
  ]) {
    assert.ok(css.includes(selector), `missing shared UI override: ${selector}`);
  }
  assert.match(css, /\.support-launcher\{[^}]*#29476a/s);
  assert.match(css, /\.admin-status::before\{[^}]*#83b4ff/s);
  assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, "shared stylesheet braces must balance");
});

test("editorial rebuild uses a warm neutral canvas and restrained blue/coral accents", () => {
  for (const token of ["--bg:#f2f0e9", "--text:#171d27", "--experience-accent:#315f9a", "--amber:#c45b3c"]) {
    assert.ok(editorial.includes(token), `missing editorial token: ${token}`);
  }
  assert.match(editorial, /@media\(max-width:760px\)/);
  assert.match(editorial, /@media\(prefers-reduced-motion:reduce\)/);
  assert.equal((editorial.match(/\\{/g) || []).length, (editorial.match(/\\}/g) || []).length);
});
