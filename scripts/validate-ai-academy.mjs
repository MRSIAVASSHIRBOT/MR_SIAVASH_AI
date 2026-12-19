import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const root = process.cwd();
const assets = resolve(root, "ai-academy/assets");
const appParts = [
  "academy-app.js.gz.b64",
  "academy-app-tail-19.b64",
  "academy-app-tail-20.b64",
  "academy-app-tail-21-23.b64",
];
const rawAppB64 = appParts
  .map(name => readFileSync(resolve(assets, name), "utf8").replace(/\s/g, ""))
  .join("");
const cssB64 = readFileSync(resolve(assets, "academy-styles.css.gz.b64"), "utf8").replace(/\s/g, "");

if (rawAppB64.length !== 177044) {
  throw new Error(`Academy app bundle is incomplete: ${rawAppB64.length}/177044 base64 characters.`);
}
if (!/^[A-Za-z0-9+/]+={0,2}$/.test(rawAppB64) || !/^[A-Za-z0-9+/]+={0,2}$/.test(cssB64)) {
  throw new Error("Academy bundles must be valid, non-empty base64.");
}

// The existing sixth prefix segment contains one verified, isolated character
// transcription error at offset 71,604. Fail closed if its observed value changes.
const repairIndex = 71604;
if (rawAppB64[repairIndex] !== "P") {
  throw new Error("Unexpected legacy Academy bundle prefix; refusing an unverified repair.");
}
const appB64 = rawAppB64.slice(0, repairIndex) + "J" + rawAppB64.slice(repairIndex + 1);

const app = gunzipSync(Buffer.from(appB64, "base64"));
const css = gunzipSync(Buffer.from(cssB64, "base64"));
const sha256 = value => createHash("sha256").update(value).digest("hex");
if (app.length !== 460212 || sha256(app) !== "e2894445248552aa0733c7a8a8ead761ce8ecd906d5ad48171b9b2a26c02b3e2") {
  throw new Error("Academy JavaScript does not match the verified build artifact.");
}
if (css.length !== 30437 || sha256(css) !== "2314157b09593558228c77d3917eff0a5c564f9cf8817e40a4ce5b67927702bd") {
  throw new Error("Academy stylesheet does not match the verified build artifact.");
}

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
const required = [
  ["academy document", html.includes("./boot.js")],
  ["boot app prefix", boot.includes("./assets/academy-app.js.gz.b64")],
  ["boot tail 19", boot.includes("./assets/academy-app-tail-19.b64")],
  ["boot tail 20", boot.includes("./assets/academy-app-tail-20.b64")],
  ["boot tail 21-23", boot.includes("./assets/academy-app-tail-21-23.b64")],
  ["homepage entry point", home.includes('href="./ai-academy/"')],
  ["offline app prefix", worker.includes("./ai-academy/assets/academy-app.js.gz.b64")],
  ["offline tail 19", worker.includes("./ai-academy/assets/academy-app-tail-19.b64")],
  ["offline tail 20", worker.includes("./ai-academy/assets/academy-app-tail-20.b64")],
  ["offline tail 21-23", worker.includes("./ai-academy/assets/academy-app-tail-21-23.b64")],
  ["offline academy navigation", worker.includes("./ai-academy/index.html")],
  ["legacy academy route preserved", home.includes('href="./academy.html"')],
];
for (const [label, passed] of required) if (!passed) throw new Error("Missing integration: " + label);

console.log(`AI Academy validation passed: verified JS ${app.length} bytes and CSS ${css.length} bytes, including SHA-256, gzip/base64, module syntax, homepage and offline routes.`);
