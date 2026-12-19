import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const script = await readFile(new URL("../scripts/site-accessibility-e2e.cjs", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");

test("browser accessibility smoke audit covers all primary public routes", () => {
  for (const route of ["index.html", "studio.html", "academy.html", "python.html", "privacy.html"]) {
    assert.ok(script.includes('"' + route + '"'), "missing audited route: " + route);
  }
});

test("browser accessibility smoke audit checks semantics, accessible names and responsive overflow", () => {
  for (const check of [
    "document title", "document language or direction", "main landmark", "visible h1",
    "duplicateIds", "unlabeledControls", "unnamedButtons", "unnamedLinks",
    "imagesWithoutAlt", "framesWithoutTitle", "unsafeBlankLinks", "content overflow",
    "axe.run", "wcag21aa", "critical/serious violations"
  ]) assert.ok(script.includes(check), "missing accessibility check: " + check);
});

test("Portfolio feedback content remains inside the main landmark", async () => {
  const studio = await readFile(new URL("../studio.html", import.meta.url), "utf8");
  const mainStart = studio.indexOf("<main");
  const feedback = studio.indexOf('id="feedback"');
  const mainEnd = studio.indexOf("</main>", feedback);
  assert.ok(mainStart >= 0 && feedback > mainStart && mainEnd > feedback,
    "the feedback section must be a descendant of the main landmark");
  assert.ok(studio.includes('id="feedback" aria-labelledby="feedback-title"'));
});

test("CI runs the site accessibility audit in the pinned Chromium environment", () => {
  assert.match(workflow, /npm install --global playwright@1\.65\.0 axe-core@4\.10\.3/);
  assert.match(workflow, /node --check scripts\/site-accessibility-e2e\.cjs/);
  assert.match(workflow, /Run site accessibility and responsive smoke audit/);
  assert.match(workflow, /node scripts\/site-accessibility-e2e\.cjs/);
});

test("Python course browser audit detects clipped hero text and verifies theme switching", () => {
  for (const check of ["pythonLayout", "titleClipping", "descriptionClipping", "Python course content is clipped", "python-course.css did not load", "theme toggle failed"]) {
    assert.ok(script.includes(check), "missing Python course browser check: " + check);
  }
});


test("all audited shared-theme routes load the unified site-wide visual system", async () => {
  const declaration = script.indexOf("const ROUTES = ");
  assert.ok(declaration >= 0, "audited route manifest must be readable");
  const start = declaration + "const ROUTES = ".length;
  const end = script.indexOf(";", start);
  assert.ok(end > start, "audited route manifest must be complete");
  const routes = JSON.parse(script.slice(start, end));
  assert.ok(routes.length >= 24, "expected the full public and application route set");
  for (const route of routes.filter(item => !["python.html", "kali-linux.html"].includes(item))) {
    const html = await readFile(new URL("../" + route, import.meta.url), "utf8");
    assert.ok(html.includes("assets/css/site-wide-rebuild.css"), "missing unified visual system on " + route);
  }
  const css = await readFile(new URL("../assets/css/site-wide-rebuild.css", import.meta.url), "utf8");
  assert.ok(css.includes("--site-accent: #56d9d2"));
  assert.ok(css.includes("@media (max-width: 640px)"));
  assert.ok(css.includes("prefers-reduced-motion: reduce"));
});

test("offline shell v109 precaches the unified site-wide stylesheet", async () => {
  const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.ok(worker.includes('CACHE_NAME = CACHE_PREFIX + "v109"'));
  assert.ok(worker.includes('"./assets/css/site-wide-rebuild.css"'));
});
