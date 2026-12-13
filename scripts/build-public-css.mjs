import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = resolve(root, "assets/css/public-design-system.source.css");
const outputPath = resolve(root, "assets/css/public-design-system.css");

export function minifyCss(input) {
  let output = "";
  let quote = null;
  let escaped = false;
  let pendingWhitespace = false;
  let inComment = false;

  for (let index = 0; index < input.length; index += 1) {
    const current = input[index];
    const next = input[index + 1];

    if (inComment) {
      if (current === "*" && next === "/") {
        inComment = false;
        index += 1;
      }
      continue;
    }

    if (quote) {
      output += current;
      if (escaped) {
        escaped = false;
        continue;
      }
      if (current === "\\") {
        escaped = true;
        continue;
      }
      if (current === quote) quote = null;
      continue;
    }

    if (current === "/" && next === "*") {
      inComment = true;
      index += 1;
      continue;
    }

    if (current === '"' || current === "'") {
      if (pendingWhitespace && output && !/[{;,:]$/.test(output)) output += " ";
      pendingWhitespace = false;
      quote = current;
      output += current;
      continue;
    }

    if (/\s/.test(current)) {
      pendingWhitespace = true;
      continue;
    }

    if (/[{},;]/.test(current)) {
      pendingWhitespace = false;
      if (current === "}" && output.endsWith(";")) output = output.slice(0, -1);
      output += current;
      continue;
    }

    if (pendingWhitespace) {
      const previous = output.at(-1);
      if (output && previous !== ":" && previous !== "," &&
          previous !== ";" && previous !== "{" && previous !== "}") {
        output += " ";
      }
      pendingWhitespace = false;
    }

    output += current;
  }

  if (inComment) throw new Error("Unterminated CSS comment");
  if (quote) throw new Error("Unterminated CSS string");
  return output.trim();
}

async function main() {
  const source = await readFile(sourcePath, "utf8");
  const expected = minifyCss(source) + "\n";

  if (process.argv.includes("--check")) {
    const actual = await readFile(outputPath, "utf8");
    if (actual !== expected) {
      process.stderr.write("public-design-system.css is stale; regenerate it with node scripts/build-public-css.mjs\n");
      process.exitCode = 1;
      return;
    }
    process.stdout.write("Public design stylesheet: source and minified asset are in sync.\n");
    return;
  }

  await writeFile(outputPath, expected, "utf8");
  process.stdout.write("Generated public-design-system.css from its readable source.\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error && error.stack) || String(error));
    process.exitCode = 1;
  });
}
