import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = process.cwd();
const appPath = resolve(root, "ai-academy/assets/academy-app.js.gz.b64");
const cssPath = resolve(root, "ai-academy/assets/academy-styles.css.gz.b64");
const appB64 = readFileSync(appPath, "utf8").replace(/\\s/g, "");
const cssB64 = readFileSync(cssPath, "utf8").replace(/\\s/g, "");
if (!appB64 || !cssB64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(appB64) || !/^[A-Za-z0-9+/]+={0,2}$/.test(cssB64)) {
  throw new Error("Academy bundles must be valid, non-empty base64.");
}
const app = gunzipSync(Buffer.from(appB64, "base64"));
const css = gunzipSync(Buffer.from(cssB64, "base64"));
if (!app.length || !css.length) throw new Error("Academy bundles decoded to empty files.");
const sourcePath = resolve(root, ".academy-app-check.mjs");
writeFileSync(sourcePath, app);
try {
  const checked = spawnSync(process.execPath, ["--check", sourcePath], { encoding: "utf8" });
  if (checked.status !== 0) throw new Error(checked.stderr || checked.stdout || "JavaScript syntax check failed.");
} finally {
  unlinkSync(sourcePath);
}
const html = readFileSync(resolve(root, "ai-academy/index.html"), "utf8");
const boot = readFileSync(resolve(root, "ai-academy/boot.js"), "utf8");
const home = readFileSync(resolve(root, "index.html"), "utf8");
const worker = readFileSync(resolve(root, "sw.js"), "utf8");
for (const [label, condition] of [
  ["academy document", html.includes("./boot.js")],
  ["boot bundle path", boot.includes("./assets/academy-app.js.gz.b64")],
  ["homepage entry point", home.includes("./ai-academy/")],
  ["offline app bundle", worker.includes("./ai-academy/assets/academy-app.js.gz.b64")],
  ["offline academy navigation", worker.includes("./ai-academy/index.html")]
]) {
  if (!condition) throw new Error("Missing integration: " + label);
}
console.log(`AI Academy validation passed: JS ${app.length} bytes, CSS ${css.length} bytes; gzip/base64, module syntax, homepage and offline routes verified.`);
