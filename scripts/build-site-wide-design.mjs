import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE = new URL("../assets/css/site-wide-design.source.css", import.meta.url);
const OUTPUT = new URL("../assets/css/site-wide-design.css", import.meta.url);

export function buildSiteWideStylesheet(source) {
  if (typeof source !== "string" || !source.trim()) {
    throw new TypeError("A non-empty site-wide design source is required");
  }

  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>+~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim() + "\n";
}

async function main() {
  const source = await readFile(SOURCE, "utf8");
  const output = buildSiteWideStylesheet(source);
  await writeFile(OUTPUT, output, "utf8");
  process.stdout.write("Built site-wide design stylesheet: " + Buffer.byteLength(output, "utf8") + " bytes.\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
