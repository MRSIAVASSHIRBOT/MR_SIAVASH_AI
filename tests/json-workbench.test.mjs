import test from "node:test";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import {
  MAX_JSON_DEPTH,
  MAX_JSON_INPUT_BYTES,
  MAX_JSON_NODES,
  inspectJsonInput,
  serializeJsonValue,
} from "../assets/js/json-workbench-core.mjs";
const page = await readFile(new URL("../json-workbench.html", import.meta.url), "utf8");

test("JSON workbench loads the canonical shared public design system", () => {
  assert.ok(page.includes('href="./assets/css/public-design-system.css"'));
  assert.ok(!page.includes("site-visual-system.css"));
  assert.ok(!page.includes("site-visual-compact.css"));
});

test("JSON workbench validates objects, arrays, strings and primitive roots", () => {
  for (const source of [
    '{"name":"MR_SIAVASH_AI","enabled":true}',
    '[1,2,3]',
    '"متن فارسی"',
    "null",
    "42",
    "false",
  ]) {
    assert.equal(inspectJsonInput(source).ok, true, source);
  }
});

test("JSON workbench rejects empty and malformed input without returning source text", () => {
  assert.deepEqual(inspectJsonInput("   "), {
    ok: false,
    code: "empty_input",
    bytes: 3,
  });
  const invalid = inspectJsonInput('{"secret":"do-not-echo",}');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.code, "invalid_json");
  assert.equal(JSON.stringify(invalid).includes("do-not-echo"), false);
});

test("JSON workbench enforces the UTF-8 input byte limit", () => {
  const ascii = "a".repeat(MAX_JSON_INPUT_BYTES + 1);
  const unicode = "ا".repeat(Math.ceil(MAX_JSON_INPUT_BYTES / 2) + 1);

  assert.equal(inspectJsonInput(ascii).code, "input_too_large");
  const result = inspectJsonInput(unicode);
  assert.equal(result.code, "input_too_large");
  assert.ok(result.bytes > MAX_JSON_INPUT_BYTES);
});

test("JSON workbench enforces nesting depth iteratively", () => {
  const depth = MAX_JSON_DEPTH + 1;
  const source = "[".repeat(depth) + "0" + "]".repeat(depth);

  const result = inspectJsonInput(source);
  assert.equal(result.ok, false);
  assert.equal(result.code, "too_deep");
  assert.ok(result.depth > MAX_JSON_DEPTH);
});

test("JSON workbench enforces the parsed value count", () => {
  const source = JSON.stringify(Array.from({ length: MAX_JSON_NODES }, (_, index) => index));
  const result = inspectJsonInput(source);

  assert.equal(result.ok, false);
  assert.equal(result.code, "too_many_nodes");
  assert.ok(result.nodes > MAX_JSON_NODES);
});

test("JSON workbench formats and compacts without changing JSON meaning", () => {
  const source = '{"items":[1,2],"name":"فارسی","active":true}';
  const parsed = inspectJsonInput(source);
  assert.equal(parsed.ok, true);

  const pretty = serializeJsonValue(parsed.value, "pretty");
  const compact = serializeJsonValue(parsed.value, "compact");

  assert.ok(pretty.text.includes("\n  \"items\""));
  assert.equal(JSON.parse(pretty.text).name, "فارسی");
  assert.equal(JSON.parse(compact.text).active, true);
  assert.ok(pretty.bytes > compact.bytes);
});

test("JSON serializer rejects unsupported modes and oversized output", () => {
  assert.throws(() => serializeJsonValue({}, "yaml"), TypeError);
  const large = { value: "x".repeat(600 * 1024) };
  assert.throws(() => serializeJsonValue(large, "compact"), RangeError);
});

test("browser workbench renders user-controlled values as text and performs no network or storage I/O", async () => {
  const source = await (await import("node:fs/promises")).readFile(
    new URL("../assets/js/json-workbench.js", import.meta.url),
    "utf8",
  );
  assert.match(source, /output\.textContent = serialized\.text/);
  assert.doesNotMatch(source, /innerHTML|outerHTML/);
  assert.doesNotMatch(source, /fetch\s*\(|localStorage|sessionStorage|indexedDB/);
});


test("JSON privacy note scopes local processing to user data and discloses static asset requests", async () => {
  const html = await (await import("node:fs/promises")).readFile(
    new URL("../json-workbench.html", import.meta.url),
    "utf8",
  );
  assert.match(html, /متن JSON فقط در حافظهٔ همین صفحه پردازش می‌شود/);
  assert.match(html, /ورودی و خروجی به Gateway، API یا سرور ارسال نمی‌شوند/);
  assert.match(html, /درخواست‌ها شامل متن JSON نیستند/);
});

test("JSON output has a valid accessible name on a region landmark", async () => {
  const html = await (await import("node:fs/promises")).readFile(
    new URL("../json-workbench.html", import.meta.url),
    "utf8",
  );
  assert.match(
    html,
    /<pre id="jsonOutput" class="json-output" role="region" tabindex="0" aria-label="خروجی JSON"/,
  );
});
