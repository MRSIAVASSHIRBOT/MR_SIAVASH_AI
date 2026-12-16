import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [html, baseCss, css, js, sw] = await Promise.all(["index.html","assets/css/home-experience.css","assets/css/home-editorial-renewal.css","assets/js/home-experience.js","sw.js"].map(read));

test("homepage reads as a personal learning and making journal", () => {
  assert.match(html, /دفتر شخصیِ یادگیری و ساخت/);
  assert.match(html, /کنجکاوی را جدی بگیر/);
  assert.match(html, /من سیاوشم/);
  assert.match(html, /یک قدم کوچک انتخاب کن/);
  assert.match(html, /experience-hero/);
  assert.match(html, /workbench-board/);
  assert.match(html, /trust-proof-strip/);
  assert.match(html, /experience-chooser/);
  assert.match(html, /experience-bento/);
  assert.match(html, /experience-practical-start/);
  assert.match(html, /استودیوی انتشار فراسو/);
  assert.match(html, /https:\/\/t\.me\/MR_SIAVASH_EL_AI_BOT/);
  assert.match(html, /فقط برای مالکِ احراز هویت‌شده/);
  assert.doesNotMatch(html, /MR_SIAVASH_HUB_AI|MR_SIAVASH_EL_AGENT|MR_SIAVASH_EL_AI(?!_BOT)|هستهٔ محلی و هماهنگی عامل‌ها/);
  for (const href of ['./python.html','./academy.html','./knowledge.html']) assert.ok(html.includes('href="' + href + '"'));
});

test("homepage offers distinct responsive editorial styling across palette families", () => {
  assert.match(baseCss, /--accent:var\(--site-accent,#56d9d2\)/);
  assert.match(baseCss, /\.workbench-board/);
  assert.match(css, /\.practical-start-card/);
  assert.match(baseCss, /\.fraso-entry/);
  assert.match(baseCss, /@media\(max-width:620px\)/);
  assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /@media\(max-width:620px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("intent chooser updates accessible route recommendations without network calls", () => {
  assert.ok(html.includes('data-intent="create"'));
  assert.ok(html.includes('data-intent="learn"'));
  assert.ok(html.includes('data-intent="explore"'));
  assert.ok(html.includes('data-intent="build"'));
  assert.match(js, /aria-pressed/);
  assert.ok(["ai-workspace.html","academy.html","research.html","tools.html"].every(x=>js.includes(x)));
  assert.doesNotMatch(js, /fetch\(|https?:/);
});

test("renewed homepage stylesheet is loaded and included in offline shell v108", () => {
  assert.ok(html.includes('./assets/css/home-editorial-renewal.css'));
  assert.ok(sw.includes('CACHE_NAME = CACHE_PREFIX + "v107"'));
  assert.ok(sw.includes('"./assets/css/home-editorial-renewal.css"'));
  assert.ok(sw.includes('"./assets/css/home-experience.css"'));
  assert.ok(sw.includes('"./assets/js/home-experience.js"'));
});
