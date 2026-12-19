import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

const [course, homepage, learn, worker, search] = await Promise.all([
  read("kali-linux.html"),
  read("index.html"),
  read("learn.html"),
  read("sw.js"),
  read("search-index.json")
]);
const index = JSON.parse(search);

test("Kali course keeps its Persian RTL identity, standalone route, and 8 chapters / 43 lessons", () => {
  assert.match(course, /<html lang="fa" dir="rtl">/);
  assert.match(course, /<title>کالی لینوکس و امنیت دفاعی \| فراسو<\/title>/);
  assert.match(course, /rel="canonical" href="https:\/\/mrsiavasshirbot\.github\.io\/MR_SIAVASH_AI\/kali-linux\.html"/);
  assert.equal((course.match(/title:"فصل/g) || []).length, 8);
  assert.equal((course.match(/id:"\d+-\d+"/g) || []).length, 43);
});

test("Kali simulator is local-only, stores progress in its own namespace, and safely renders terminal output", () => {
  assert.ok(course.includes('class="course-notice"'));
  assert.match(course, /<h1 class="course-heading">کالی لینوکس و امنیت دفاعی<\/h1>/);
  assert.match(course, /@media\(max-width:360px\)[\s\S]*?grid-template-columns:38px minmax\(0,1fr\) auto/);
  assert.ok(course.includes('faraso_kali_course_progress_v1'));
  assert.ok(course.includes("o.textContent = res.out"));
  assert.doesNotMatch(course, /o\.innerHTML\s*=\s*res\.out/);
  assert.ok(course.includes("127.0.0.1"));
  assert.match(course, /right:-290px/);
  assert.match(course, /sidebar\.inert = mobile && !expanded/);
  assert.match(course, /aria-hidden/);
  assert.match(course, /aria-expanded/);
  assert.match(course, /Escape/);
  assert.match(course, /127\.0\.0\.1.*?(?:localhost|::1)/s);
  assert.doesNotMatch(course, /^\s*(?:msfvenom|meterpreter|hydra|aircrack-ng|airodump-ng)\s+/im);
  assert.doesNotMatch(course, /--os-shell|--file-read|rm -rf|shred -u|wipe -rf/i);
  assert.doesNotMatch(course, /new Function\s*\(|\beval\s*\(/);
});

test("Kali course is linked from the homepage, learning directory, sitemap, and site search", () => {
  assert.ok(homepage.includes('href="./kali-linux.html"'));
  assert.ok(learn.includes('href="./kali-linux.html"'));
  assert.ok(index.items.some(item => item.id === "course-kali-linux" && item.href === "./kali-linux.html"));
  assert.ok(worker.includes('"./kali-linux.html"'));
});

test("Kali course is included in the offline navigation route", () => {
  assert.ok(worker.includes('requestUrl: new URL("./kali-linux.html", scopeUrl).href, cacheUrl: new URL("./kali-linux.html", scopeUrl).href'));
});
