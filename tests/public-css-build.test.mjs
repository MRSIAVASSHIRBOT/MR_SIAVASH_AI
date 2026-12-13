import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { minifyCss } from "../scripts/build-public-css.mjs";

test("the published public design stylesheet is generated from the readable source", async () => {
  const source = await readFile(new URL("../assets/css/public-design-system.source.css", import.meta.url), "utf8");
  const output = await readFile(new URL("../assets/css/public-design-system.css", import.meta.url), "utf8");
  assert.equal(output, minifyCss(source) + "\\n");
  assert.ok(output.length < source.length, "generated stylesheet should reduce the first-party payload");
});
