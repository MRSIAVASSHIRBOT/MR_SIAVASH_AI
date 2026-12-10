import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);

test("home page links directly to the official EL_AI Telegram assistant", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");
  assert.match(html, /href="https:\/\/t\\.me\\/MR_SIAVASH_EL_AI\\?start=website"/);
  assert.match(html, /target="_blank" rel="noopener noreferrer">گفت‌وگو با دستیار تلگرام/);
});

test("contact directory distinguishes EL_AI from the personal Telegram contact", async () => {
  const html = await readFile(new URL("contact.html", root), "utf8");
  assert.match(html, /@MR_SIAVASH_EL_AI/);
  assert.match(html, /href="https:\/\/t\.me\/MR_SIAVASH_EL_AI\?start=website"/);
  assert.match(html, /دکمهٔ «فضای شخصی»/);
  assert.match(html, /\/website/);
  assert.match(html, /href="https:\/\/t\.me\/MR_SIAVASH_EL_AI"/);
  assert.match(html, /@MR_SIAVASH_IR_BOT/);
  assert.match(html, /تلگرام؛ حساب ارتباطی/);
});

test("shared navigation opens the official Telegram assistant safely in a new tab", async () => {
  const js = await readFile(new URL("assets/js/main.js", root), "utf8");
  assert.match(js, /\["دستیار تلگرام","https:\/\/t\.me\/MR_SIAVASH_EL_AI","telegram"\]/);
  assert.match(js, /if\(key==="telegram"\)\s*\{\s*a\.target="_blank";\s*a\.rel="noopener noreferrer";\s*\}/);
});

test("public site entry points do not claim a shared website account or Hub session", async () => {
  const [html, contact, js] = await Promise.all([
    readFile(new URL("index.html", root), "utf8"),
    readFile(new URL("contact.html", root), "utf8"),
    readFile(new URL("assets/js/main.js", root), "utf8"),
  ]);
  const all = html + contact + js;
  assert.doesNotMatch(all, /Authorization:\s*Bearer|HUB_ACCESS_TOKEN|TELEGRAM_BOT_TOKEN/);
  assert.doesNotMatch(all, /localStorage\.setItem\([^)]*(?:token|credential|telegram)/i);
});
