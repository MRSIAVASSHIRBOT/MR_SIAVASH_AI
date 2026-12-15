import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  STATIC_PAGE_BUDGETS,
  checkStaticPagePayloadBudgets,
  measureStaticPagePayload,
} from "./static-page-budget.mjs";

test("measures a page and recursively follows only local first-party assets", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "static-payload-"));
  try {
    await mkdir(path.join(root, "assets", "css"), { recursive: true });
    await mkdir(path.join(root, "assets", "js"), { recursive: true });
    await writeFile(
      path.join(root, "index.html"),
      `<!doctype html><link rel="stylesheet" href="./assets/css/site.css">
       <script src="./assets/js/app.js"></script>
       <script src="https://cdn.example.invalid/remote.js"></script>`,
    );
    await writeFile(
      path.join(root, "assets", "css", "site.css"),
      '@import "./tokens.css"; body { background: url("../mark.svg"); }',
    );
    await writeFile(path.join(root, "assets", "css", "tokens.css"), ":root { --gap: 1rem; }");
    await writeFile(path.join(root, "assets", "mark.svg"), "<svg></svg>");
    await writeFile(
      path.join(root, "assets", "js", "app.js"),
      'import { run } from "./helper.mjs"; void import("./lazy.mjs"); const script=document.createElement("script"); script.src="./runtime.js"; const style=document.createElement("link"); style.href="./runtime.css"; fetch("./catalog.json"); run();',
    );
    await writeFile(path.join(root, "assets", "js", "helper.mjs"), "export const run = () => true;");
    await writeFile(path.join(root, "assets", "js", "lazy.mjs"), "export const lazy = true;");
    await writeFile(path.join(root, "runtime.js"), "console.log(\"runtime\");");
    await writeFile(path.join(root, "runtime.css"), "body{color:inherit}");
    await writeFile(path.join(root, "catalog.json"), "{\"ok\":true}");

    const result = await measureStaticPagePayload(root, "index.html");
    const expected = [
      "index.html",
      "assets/css/site.css",
      "assets/css/tokens.css",
      "assets/mark.svg",
      "assets/js/app.js",
      "assets/js/helper.mjs",
      "assets/js/lazy.mjs",
      "runtime.js",
      "runtime.css",
      "catalog.json",
    ];
    assert.deepEqual(new Set(result.assets.map((asset) => asset.path)), new Set(expected));
    assert.equal(result.assetCount, expected.length - 1);
    assert.ok(result.gzipBytes > 0);
    assert.equal(
      result.totalBytes,
      result.assets.reduce((sum, asset) => sum + asset.bytes, 0),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("reports over-budget pages and missing first-party assets as failures", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "static-budget-fail-"));
  try {
    await writeFile(
      path.join(root, "index.html"),
      '<script src="./app.js"></script>',
    );
    await writeFile(path.join(root, "app.js"), "console.log('payload');");

    const overBudget = await checkStaticPagePayloadBudgets(root, [
      { page: "index.html", maxBytes: 1 },
    ]);
    assert.equal(overBudget[0].passed, false);
    assert.ok(overBudget[0].totalBytes > overBudget[0].budgetBytes);

    const compressedOverBudget = await checkStaticPagePayloadBudgets(root, [
      { page: "index.html", maxBytes: 100_000, maxGzipBytes: 1 },
    ]);
    assert.equal(compressedOverBudget[0].passed, false);
    assert.ok(compressedOverBudget[0].gzipBytes > compressedOverBudget[0].gzipBudgetBytes);

    const missing = await checkStaticPagePayloadBudgets(root, [
      { page: "missing.html", maxBytes: 100 },
    ]);
    assert.equal(missing[0].passed, false);
    assert.match(missing[0].error, /ENOENT/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("does not count external or data URL resources", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "static-budget-external-"));
  try {
    await mkdir(path.join(root, "assets", "js"), { recursive: true });
    await writeFile(
      path.join(root, "index.html"),
      '<link rel="stylesheet" href="https://cdn.example.invalid/site.css"><script src="data:text/javascript,1"></script><script src="./assets/js/app.js"></script>',
    );
    await writeFile(path.join(root, "assets", "js", "app.js"), 'fetch("/api/items"); fetch("https://api.example.invalid/data.json");');
    const result = await measureStaticPagePayload(root, "index.html");
    assert.equal(result.assetCount, 1);
    assert.equal(result.assets.length, 2);
    assert.ok(result.assets.some(asset => asset.path === "assets/js/app.js"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("AI Workspace has an explicit first-party payload budget", () => {
  const workspace = STATIC_PAGE_BUDGETS.find(item => item.page === "ai-workspace.html");
  assert.ok(workspace);
  assert.equal(workspace.maxBytes, 335_000);
  assert.equal(workspace.maxGzipBytes, 110_000);
});

test("homepage raw budget allows the measured immersive experience while preserving gzip guard", () => {
  const homepage = STATIC_PAGE_BUDGETS.find(item => item.page === "index.html");
  assert.ok(homepage);
  assert.equal(homepage.maxBytes, 151_000);
  assert.equal(homepage.maxGzipBytes, 40_000);
});
test("shared navigation assets fit the raw budgets while gzip limits remain strict", () => {
  const limits = Object.fromEntries(STATIC_PAGE_BUDGETS.map(item => [item.page, item.maxBytes]));
  assert.equal(limits["site-map.html"], 112_000);
  assert.equal(limits["agent.html"], 120_000);
  assert.equal(limits["tools.html"], 133_000);
  for (const page of ["index.html", "site-map.html", "agent.html", "tools.html"]) {
    const budget = STATIC_PAGE_BUDGETS.find(item => item.page === page);
    assert.equal(budget.maxGzipBytes, 40_000, page + " must keep the original transfer-size guard");
  }
});
