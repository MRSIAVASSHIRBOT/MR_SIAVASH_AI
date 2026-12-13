import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
const css=await readFile(new URL("../assets/css/home-experience.css",import.meta.url),"utf8");
const js=await readFile(new URL("../assets/js/home-experience.js",import.meta.url),"utf8");
const sw=await readFile(new URL("../sw.js",import.meta.url),"utf8");
test("homepage presents an interactive goal-led experience",()=>{
 assert.match(html,/experience-hero/);assert.match(html,/chooseYourPath/);assert.match(html,/experience-bento/);
 for(const key of ["create","learn","explore","build"])assert.ok(html.includes('data-intent="'+key+'"'));
 assert.match(html,/assets\\/css\\/home-experience\\.css/);assert.match(html,/assets\\/js\\/home-experience\\.js/);
});
test("homepage is responsive, theme-aware and respects reduced motion",()=>{
 assert.match(css,/--accent:#56d9d2/);assert.match(css,/@media\\(max-width:620px\\)/);assert.match(css,/prefers-reduced-motion:reduce/);
});
test("intent chooser updates accessible route recommendations without network calls",()=>{
 assert.match(js,/aria-pressed/);assert.match(js,/ai-workspace\\.html/);assert.match(js,/academy\\.html/);assert.doesNotMatch(js,/fetch\\(|https?:/);
});
test("homepage assets are included in offline shell v93",()=>{
 assert.match(sw,/CACHE_NAME = CACHE_PREFIX \\+ "v93"/);assert.match(sw,/"\\.\\/assets\\/css\\/home-experience\\.css"/);assert.match(sw,/"\\.\\/assets\\/js\\/home-experience\\.js"/);
});