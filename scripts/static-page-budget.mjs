import { readFile } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

// The unified site-wide stylesheet adds a shared visual layer to the public
// routes. Raw limits account for that single first-party asset; gzip limits
// remain unchanged and continue to guard the actual transferred payload.
export const STATIC_PAGE_BUDGETS = Object.freeze([
  { page: "index.html", maxBytes: 140_000, maxGzipBytes: 40_000 },
  { page: "site-map.html", maxBytes: 108_000, maxGzipBytes: 40_000 },
  { page: "agent.html", maxBytes: 116_000, maxGzipBytes: 40_000 },
  { page: "tools.html", maxBytes: 130_000, maxGzipBytes: 40_000 },
  { page: "content.html", maxBytes: 132_000, maxGzipBytes: 40_000 },
  { page: "json-workbench.html", maxBytes: 133_000, maxGzipBytes: 40_000 },
  { page: "ai-workspace.html", maxBytes: 335_000, maxGzipBytes: 110_000 },
  { page: "academy.html", maxBytes: 450_000, maxGzipBytes: 220_000 },
  { page: "python.html", maxBytes: 330_000, maxGzipBytes: 160_000 },
]);

const SITE_ORIGIN = "https://static-budget.invalid";

function resolveLocalReference(root, sourcePath, reference) {
  if (typeof reference !== "string" || !reference.trim()) return null;
  const value = reference.trim();
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return null;

  let url;
  try {
    const sourceUrl = new URL(sourcePath.replace(/^\//, ""), SITE_ORIGIN + "/");
    url = new URL(value, sourceUrl);
  } catch {
    return null;
  }
  if (url.origin !== SITE_ORIGIN) return null;

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  const fullPath = resolve(root, "." + decodedPath);
  const relativePath = relative(root, fullPath);
  if (relativePath === "" || relativePath.startsWith("..") || isAbsolute(relativePath)) {
    throw new Error(`Local asset reference escapes the repository: ${reference}`);
  }
  return relativePath.replaceAll("\\", "/");
}

function collectReferences(source, extension) {
  const references = [];
  if (extension === ".html") {
    for (const match of source.matchAll(/<script\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1[^>]*>/gi)) {
      references.push({ value: match[2], base: "page" });
    }
    for (const match of source.matchAll(/<link\b[^>]*\bhref\s*=\s*(["'])([^"']+\.css(?:[?#][^"']*)?)\1[^>]*>/gi)) {
      references.push({ value: match[2], base: "page" });
    }
  } else if (extension === ".js" || extension === ".mjs") {
    const importPatterns = [
      /\bimport\s+(?:[^;"']*?\s+from\s+)?["']([^"']+)["']/g,
      /\bexport\s+[^;"']*?\s+from\s+["']([^"']+)["']/g,
      /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    ];
    for (const pattern of importPatterns) {
      for (const match of source.matchAll(pattern)) references.push({ value: match[1], base: "source" });
    }
    const runtimePatterns = [
      /\b(?:script|link|style)\.src\s*=\s*["']([^"']+)["']/g,
      /\b(?:script|link|style)\.href\s*=\s*["']([^"']+)["']/g,
      /\bfetch\s*\(\s*["']([^"']+)["']/g,
    ];
    for (const pattern of runtimePatterns) {
      for (const match of source.matchAll(pattern)) {
        if (/\.[a-z0-9]{1,8}(?:[?#]|$)/i.test(match[1])) {
          references.push({ value: match[1], base: "page" });
        }
      }
    }
  } else if (extension === ".css") {
    const patterns = [
      /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/gi,
      /url\(\s*["']?([^"')\s]+)["']?\s*\)/gi,
    ];
    for (const pattern of patterns) {
      for (const match of source.matchAll(pattern)) references.push({ value: match[1], base: "source" });
    }
  }
  return references;
}

export async function measureStaticPagePayload(root, page) {
  const repositoryRoot = resolve(root);
  const pagePath = resolveLocalReference(repositoryRoot, "index.html", page);
  if (!pagePath || !pagePath.endsWith(".html")) {
    throw new Error(`Invalid page entry: ${page}`);
  }

  const visited = new Map();

  async function visit(relativePath) {
    if (visited.has(relativePath)) return;
    const absolutePath = resolve(repositoryRoot, relativePath);
    const rel = relative(repositoryRoot, absolutePath);
    if (rel.startsWith("..") || isAbsolute(rel)) {
      throw new Error(`Asset path escapes repository root: ${relativePath}`);
    }
    const bytes = await readFile(absolutePath);
    visited.set(relativePath, bytes.byteLength);

    const extension = extname(relativePath).toLowerCase();
    if (![".html", ".js", ".mjs", ".css"].includes(extension)) return;

    const content = bytes.toString("utf8");
    for (const item of collectReferences(content, extension)) {
      const basePath = item.base === "page" ? pagePath : relativePath;
      const dependency = resolveLocalReference(repositoryRoot, basePath, item.value);
      if (dependency) await visit(dependency);
    }
  }

  await visit(pagePath);
  const assets = [...visited.entries()]
    .map(([path, bytes]) => ({ path, bytes }))
    .sort((left, right) => right.bytes - left.bytes || left.path.localeCompare(right.path));
  const totalBytes = assets.reduce((sum, asset) => sum + asset.bytes, 0);
  let gzipBytes = 0;
  for (const assetPath of visited.keys()) {
    gzipBytes += gzipSync(await readFile(resolve(repositoryRoot, assetPath)), { level: 9 }).byteLength;
  }
  return {
    page,
    totalBytes,
    gzipBytes,
    assetBytes: totalBytes - (visited.get(pagePath) || 0),
    assetCount: assets.length - 1,
    assets,
  };
}

export async function checkStaticPagePayloadBudgets(
  root,
  budgets = STATIC_PAGE_BUDGETS,
) {
  const results = [];
  for (const budget of budgets) {
    try {
      const measured = await measureStaticPagePayload(root, budget.page);
      results.push({
        ...measured,
        budgetBytes: budget.maxBytes,
        gzipBudgetBytes: budget.maxGzipBytes ?? budget.maxBytes,
        passed: measured.totalBytes <= budget.maxBytes && measured.gzipBytes <= (budget.maxGzipBytes ?? budget.maxBytes),
      });
    } catch (error) {
      results.push({
        page: budget.page,
        totalBytes: null,
        gzipBytes: null,
        assetBytes: null,
        assetCount: null,
        assets: [],
        budgetBytes: budget.maxBytes,
        gzipBudgetBytes: budget.maxGzipBytes ?? budget.maxBytes,
        passed: false,
        error: error instanceof Error ? error.message : "Static page measurement failed",
      });
    }
  }
  return results;
}

async function run() {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const results = await checkStaticPagePayloadBudgets(root);
  for (const result of results) {
    if (!result.passed) {
      const detail = result.error || `raw ${result.totalBytes}/${result.budgetBytes} bytes; gzip ${result.gzipBytes}/${result.gzipBudgetBytes} bytes`;
      process.stderr.write(`FAIL ${result.page}: ${detail}\n`);
      continue;
    }
    process.stdout.write(
      `PASS ${result.page}: raw ${result.totalBytes}/${result.budgetBytes} bytes; gzip ${result.gzipBytes}/${result.gzipBudgetBytes} bytes across ${result.assetCount} linked assets\n`,
    );
  }
  if (results.some((result) => !result.passed)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run();
}
