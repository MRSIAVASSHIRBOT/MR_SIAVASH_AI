import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

const palettes = ["brand", "masculine", "feminine", "neutral"];

test("Academy and Python independently load the shared four-family theme matrix", async () => {
  const [academy, python, matrix, picker, mode] = await Promise.all([
    read("academy.html"),
    read("python.html"),
    read("assets/css/route-theme-matrix.css"),
    read("assets/js/visual-themes.js"),
    read("assets/js/route-theme-mode.js")
  ]);
  for (const [route, html] of [["Academy", academy], ["Python", python]]) {
    assert.match(html, /assets\/css\/route-theme-matrix\.css/, route + " must load the route palette tokens");
    assert.match(html, /assets\/js\/route-theme-mode\.js/, route + " must load the independent mode toggle");
    assert.match(html, /assets\/js\/visual-themes\.js/, route + " must load the four-family picker");
    assert.match(html, /id="themeToggle"/, route + " must expose the light/dark toggle");
  }
  assert.match(picker, /id:"brand"/);
  assert.match(picker, /id:"masculine"/);
  assert.match(picker, /id:"feminine"/);
  assert.match(picker, /id:"neutral"/);
  assert.match(mode, /mrsiavash-theme/);
  assert.match(mode, /root\.dataset\.theme=light\?"light":"dark"/);
  for (const palette of palettes) {
    for (const modeName of ["dark", "light"]) {
      const selector = modeName === "dark"
        ? ':root[data-palette="' + palette + '"] body[data-route-family="'
        : ':root[data-theme="light"][data-palette="' + palette + '"] body[data-route-family="';
      assert.ok(matrix.includes(selector + 'academy"]'), "Academy missing " + palette + "/" + modeName);
      assert.ok(matrix.includes(selector + 'python"]'), "Python missing " + palette + "/" + modeName);
    }
  }
});

test("route palette bridge styles real learning surfaces using semantic tokens", async () => {
  const matrix = await read("assets/css/route-theme-matrix.css");
  for (const selector of [
    'body[data-route-family="academy"] .academy-hero',
    'body[data-route-family="academy"] .academy-toolbar',
    'body[data-route-family="academy"] .academy-dashboard',
    'body[data-route-family="academy"] .course-card',
    'body[data-route-family="python"]'
  ]) assert.ok(matrix.includes(selector), "missing route surface selector: " + selector);
  for (const token of ["var(--ac-bg)", "var(--ac-panel)", "var(--ac-raised)", "var(--ac-accent)", "var(--py-bg)", "var(--py-surface)", "var(--py-accent)"]) {
    assert.ok(matrix.includes(token), "missing semantic token usage: " + token);
  }
  assert.match(matrix, /visual-theme-menu/);
  assert.match(matrix, /max-width:760px/);
});
