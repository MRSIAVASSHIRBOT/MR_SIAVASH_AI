import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
const css=await readFile(new URL("../assets/css/home-experience.css",import.meta.url),"utf8");
const js=await readFile(new URL("../assets/js/home-experience.js",import.meta.url),"utf8");
const sw=await readFile(new URL("../sw.js",import.meta.url),"utf8");
test("homepage presents an interactive goal-led experience",()=>{
 assert.ok(html.includes("experience-hero"));assert.ok(html.includes("chooseYourPath"));assert.ok(html.includes("experience-bento"));
 assert.ok(html.includes("workbench-board"));assert.ok(html.includes("trust-proof-strip"));assert.ok(html.includes("experience-principles"));assert.ok(html.includes("چیزهایی که یاد می‌گیریم"));
 assert.doesNotMatch(html,/data-project-evidence="(site|hub|telegram|agent)" data-project-evidence=/);
 for(const sha of ["3d61e4c","269add9","98eeacd","e23e2b4"])assert.ok(html.includes(sha));
 for(const key of ["create","learn","explore","build"])assert.ok(html.includes('data-intent="'+key+'"'));
 assert.ok(html.includes('href="./assets/css/home-experience.css"'));assert.ok(html.includes('src="./assets/js/home-experience.js"'));
});
test("homepage is responsive, theme-aware and respects reduced motion",()=>{
 assert.ok(css.includes("--accent:var(--site-accent,#56d9d2)"));assert.ok(css.includes(".workbench-board"));assert.ok(css.includes(".principle-grid"));assert.ok(css.includes("inset:-12% 32% auto 0"));assert.ok(css.includes("@media(max-width:620px)"));assert.ok(css.includes("prefers-reduced-motion:reduce"));
});
test("intent chooser updates accessible route recommendations without network calls",()=>{
 assert.ok(js.includes("aria-pressed"));assert.ok(js.includes("ai-workspace.html"));assert.ok(js.includes("academy.html"));assert.ok(!js.includes("fetch("));assert.ok(!js.includes("https:"));
});
test("homepage assets are included in offline shell v103",()=>{
 assert.ok(sw.includes('CACHE_NAME = CACHE_PREFIX + "v103"'));assert.ok(sw.includes('"./assets/css/home-experience.css"'));assert.ok(sw.includes('"./assets/js/home-experience.js"'));
});