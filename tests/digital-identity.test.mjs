import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const worker = await readFile(new URL("../sw.js", import.meta.url), "utf8");
const pages = ["research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html"];

test("Digital Identity pages have static shell entries and offline navigation fallbacks", () => {
  assert.match(worker, /CACHE_NAME = CACHE_PREFIX \\+ "v70"/);
  for (const page of pages) {
    assert.ok(worker.includes('"./' + page + '"'), "missing shell entry for " + page);
    assert.ok(worker.includes('requestUrl: new URL("./' + page + '", scopeUrl).href, cacheUrl: new URL("./' + page + '", scopeUrl).href'), "missing offline navigation target for " + page);
  }
});
