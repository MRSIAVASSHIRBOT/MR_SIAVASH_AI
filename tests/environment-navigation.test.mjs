import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("isolated learning and creative environments load shared navigation behavior and scoped styling", async () => {
  const cases = [
    ["academy.html", "./assets/css/route-theme-matrix.css"],
    ["python.html", "./assets/css/route-theme-matrix.css"],
    ["studio.html", "./studio-portfolio.css"],
    ["subtitle-studio.html", "./subtitle-studio.css"],
    ["academy-content-studio.html", "./academy.css"]
  ];
  for (const [path, stylesheet] of cases) {
    const html = await read(path);
    assert.ok(html.includes(stylesheet), path + " must load its route-specific visual layer");
    assert.ok(html.includes("./assets/js/environment-navigation.js"), path + " must load shared environment navigation");
  }
  const academy = await read("academy.html");
  const python = await read("python.html");
  assert.match(academy, /data-route-family="academy"/);
  assert.match(python, /data-route-family="python"/);
  for (const path of ["studio.html", "subtitle-studio.html", "academy-content-studio.html"]) {
    const html = await read(path);
    assert.match(html, /data-environment-page=/, path + " must identify its standalone environment");
  }
});

test("shared environment navigation groups all first-party destinations and closes accessibly", async () => {
  const script = await read("assets/js/environment-navigation.js");
  const stylesheets = ["assets/css/route-theme-matrix.css", "studio-portfolio.css", "subtitle-studio.css", "academy.css"];
  const css = (await Promise.all(stylesheets.map(read))).join("\n");
  for (const route of ["./index.html", "./learn.html", "./academy.html", "./python.html", "./ai-workspace.html", "./studio.html", "./subtitle-studio.html", "./tools.html", "./projects.html", "./knowledge.html", "./research.html", "./lab.html", "./contact.html", "./privacy.html"]) {
    assert.ok(script.includes(route), "missing route in shared environment navigation: " + route);
  }
  assert.match(script, /aria-label","بازکردن فهرست همهٔ بخش‌های سایت"/);
  assert.match(script, /event\.key==="Escape"/);
  assert.match(script, /document\.addEventListener\("click"/);
  assert.match(css, /\.environment-navigation-menu/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("standalone navigation module is included in the offline shell v109", async () => {
  const sw = await read("sw.js");
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v109"/);
  assert.ok(sw.includes('"./assets/js/environment-navigation.js"'));
  assert.ok(sw.includes('"./assets/js/site-navigation.js"'));
});
