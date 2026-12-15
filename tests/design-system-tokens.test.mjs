import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFile(new URL(path, root), "utf8");

test("semantic design tokens define the agreed color, type, spacing, shape, focus and motion roles", async () => {
  const css = await read("assets/css/design-tokens.css");
  const tokens = [
    "--ds-color-canvas", "--ds-color-surface", "--ds-color-surface-raised",
    "--ds-color-border", "--ds-color-text-primary", "--ds-color-text-muted",
    "--ds-color-accent", "--ds-color-accent-strong", "--ds-color-warning",
    "--ds-color-focus-ring", "--ds-color-text-on-accent", "--ds-font-family-body",
    "--ds-font-size-body", "--ds-line-height-body", "--ds-space-1", "--ds-space-12",
    "--ds-radius-control", "--ds-radius-card", "--ds-shadow-overlay",
    "--ds-focus-width", "--ds-focus-offset", "--ds-motion-duration-standard",
    "--ds-motion-easing-standard"
  ];
  for (const token of tokens) assert.ok(css.includes(token), `missing token: ${token}`);
});

test("semantic color tokens adapt to the public-shell and legacy route variable contracts", async () => {
  const css = await read("assets/css/design-tokens.css");
  const shell = await read("assets/css/style.css");
  const legacy = await read("styles.css");
  const studio = await read("studio.css");
  const foundation = await read("foundation.css");
  const editorial = await read("editorial-rebuild.css");
  assert.match(css, /--ds-color-canvas:\s*var\(--bg,/);
  assert.match(css, /--ds-color-surface:\s*var\(--surface,/);
  assert.match(css, /--ds-color-border:\s*var\(--experience-border,\s*var\(--border,\s*var\(--line,/);
  assert.match(css, /--ds-color-accent:\s*var\(--experience-accent,\s*var\(--accent,\s*var\(--green,/);
  assert.match(css, /--ds-color-warning:\s*var\(--warning,\s*var\(--amber,/);
  assert.match(shell, /color:\s*var\(--ds-color-text-primary/);
  assert.match(shell, /outline:\s*var\(--ds-focus-width/);
  assert.match(shell, /border-radius:\s*var\(--ds-radius-card/);
  assert.match(legacy, /color:\s*var\(--ds-color-text-primary/);
  assert.match(legacy, /outline:\s*var\(--ds-focus-width/);
  assert.match(studio, /var\(--ds-color-text-primary/);
  assert.match(studio, /var\(--ds-color-focus-ring/);
});

test("public-shell pages load the same design system directly after route styles", async () => {
  for (const page of ["index.html", "agent.html", "identity.html", "projects.html", "privacy.html"]) {
    const html = await read(page);
    const siteIndex = html.indexOf("./assets/css/public-design-system.css");
    const baseIndex = html.indexOf("./assets/css/style.css");
    const tokenIndex = html.indexOf("./assets/css/design-tokens.css");
    assert.ok(siteIndex >= 0, page + " must load the canonical public design system");
    if (page === "index.html" || page === "agent.html") {
      assert.equal(baseIndex, -1, "index.html must not load the legacy shared stylesheet");
      assert.equal(tokenIndex, -1, "homepage uses a self-contained visual theme");
    } else {
      assert.ok(baseIndex >= 0, page + " must load the established base stylesheet");
      if (tokenIndex >= 0) assert.ok(tokenIndex > baseIndex, page + " must load semantic aliases after the base palette");
      assert.ok(siteIndex > Math.max(baseIndex, tokenIndex), page + " must load the visual system last");
    }
  }
});

test("all public routes use the same canonical visual system without legacy aliases", async () => {
  for (const page of ["tools.html", "content.html", "json-workbench.html"]) {
    const html = await read(page);
    assert.ok(html.includes("./assets/css/public-design-system.css"), page + " must load the canonical public design system");
    assert.doesNotMatch(html, /site-visual-system\.css|site-visual-compact\.css/);
  }
});

test("interactive route families declare their intended visual architecture", async () => {
  const pages = ["studio.html", "academy.html", "legacy-app.html", "academy-content-studio.html", "subtitle-studio.html", "admin-support.html"];
  for (const page of pages) {
    const html = await read(page);
    const stylesheets = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)].map(match => match[0]);
    assert.ok(stylesheets.length > 0, page + " must declare its stylesheet stack");
    if (page !== "admin-support.html") {
      if (page === "academy.html") assert.ok(stylesheets.at(-1).includes("route-navigation.css"), page + " must load the Academy visual repair last");
      else assert.ok(stylesheets.at(-1).includes("site-wide-rebuild.css"), page + " must load the unified visual layer last");
      assert.ok(stylesheets.some(item => item.includes("workspace-visual-system.css")), page + " must preserve workspace visual styles");
    } else {
      assert.ok(stylesheets.at(-1).includes("workspace-visual-system.css"), page + " must load workspace visual styles last");
    }
    assert.ok(html.includes("data-route-family="), page + " must declare its visual route family");
  }
  const python = await read("python.html");
  const pythonStyles = [...python.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(pythonStyles, ["./python-course.css", "./assets/css/route-theme-matrix.css", "./assets/css/route-navigation.css"]);
  assert.ok(python.includes('data-route-family="python"'));
});

test("legacy route family identity is explicit and does not infer account or runtime capabilities", async () => {
  const expected = new Map([
    ["studio.html", "studio"],
    ["academy.html", "academy"],
    ["legacy-app.html", "legacy-app"],
    ["academy-content-studio.html", "academy-content-studio"]
  ]);
  for (const [page, family] of expected) {
    const html = await read(page);
    assert.ok(html.includes(`data-route-family="${family}"`), page + " must declare its route family");
  }
});

test("the offline shell precaches the canonical public visual system and legacy aliases in v105", async () => {
  const sw = await read("sw.js");
  assert.ok(sw.includes('CACHE_NAME = CACHE_PREFIX + "v105"'));
  assert.ok(sw.includes('"./assets/css/public-design-system.css"'));
  assert.ok(sw.includes('"./assets/css/site-visual-system.css"'));
  assert.ok(sw.includes('"./assets/css/workspace-visual-system.css"'));
  assert.ok(sw.includes('"./assets/css/site-visual-compact.css"'));
});

test("reduced-motion settings collapse semantic motion tokens", async () => {
  const css = await read("assets/css/design-tokens.css");
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /--ds-motion-duration-standard:\s*0\.01ms/);
  assert.match(css, /--ds-motion-duration-reveal:\s*0\.01ms/);
});
