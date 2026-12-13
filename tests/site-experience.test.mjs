import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
const [home,map,css,js,nav,sitemap,index,worker,manifest,mapCss]=await Promise.all([
"index.html","site-map.html","assets/css/public-design-system.css","assets/js/site-experience.js",
"assets/js/site-navigation.js","sitemap.xml","agent-index.json","sw.js","scripts/verify-pages-publication.mjs","assets/css/site-map.css"
].map(read));
test("home page has one primary action and evidence-based trust links",()=>{
const hero=home.slice(home.indexOf('<section class="hero"'),home.indexOf("</section>"));
assert.equal((hero.match(/class="button button-primary"/g)||[]).length,1);
assert.match(hero,/hero-utility-links/);assert.match(home,/trust-proof-strip/);
});
test("human sitemap is accessible and present in the XML sitemap and public index",()=>{
assert.match(map,/<html lang="fa" dir="rtl">/);assert.match(map,/<main id="main"/);assert.match(map,/site-sitemap-grid/);
assert.match(sitemap,/\/site-map\.html/);assert.ok(JSON.parse(index).pages.some(x=>x.id==="site-map"));assert.match(manifest,/"site-map\.html"/);
});
test("shared experience includes searchable index, breadcrumbs, rich footer and keyboard shortcuts",()=>{
assert.ok(js.includes("siteSearchDialog"));assert.ok(js.includes("search-index.json"));assert.ok(js.includes("Control+K Meta+K"));assert.ok(js.includes("site-breadcrumb"));assert.ok(js.includes("site-experience-footer"));assert.ok(js.includes("siteBackToTop"));
assert.ok(css.includes("site-search-dialog"));assert.match(css,/site-breadcrumb/);assert.match(css,/site-experience-footer-grid/);
});
test("shared CSS covers Persian typography, small screens, reduced motion, print and forced colors",()=>{
assert.ok(css.includes("font-size:clamp(16px"));assert.ok(css.includes("@media(max-width:380px)"));assert.ok(css.includes("prefers-reduced-motion:reduce"));assert.ok(css.includes("@media print"));assert.ok(css.includes("forced-colors:active"));
});
test("new shared routes are cached offline in service worker v94",()=>{
assert.match(worker,/CACHE_NAME = CACHE_PREFIX \+ "v94"/);for(const p of ["./site-map.html","./og-image.svg","./assets/js/site-experience.js"])assert.ok(worker.includes('"'+p+'"'),p);assert.match(nav,/site-map\.html/);
});
test("navigation and human sitemap use the same five task-oriented journeys",()=>{
assert.equal((nav.match(/title:"/g)||[]).length,5);
assert.equal((map.match(/class="site-sitemap-group"/g)||[]).length,5);
for(const [href,key] of [
["./site-map.html","site-map"],["./academy.html","academy"],["./python.html","python"],
["./ai-engineering.html","ai-engineering"],["./software-engineering.html","software-engineering"],
["./cybersecurity.html","cybersecurity"],["./ai-workspace.html","ai-workspace"],
["./content.html","content"],["./studio.html","studio"],["./subtitle-studio.html","subtitle-studio"],
["./academy-content-studio.html","academy-content-studio"],["./tools.html","tools"],
["./json-workbench.html","json-workbench"],["./lab.html","lab"],["./agent.html","agent"],
["./projects.html","projects"],["./identity.html","identity"],["./contact.html","contact"],
["./privacy.html","privacy"]
]){
 assert.ok(nav.includes(href), "navigation missing "+href);
 assert.ok(nav.includes('"'+key+'"'), "navigation key missing "+key);
 assert.ok(map.includes('href="'+href+'"'), "site map missing "+href);
}
assert.ok(nav.includes("group.description"));
assert.ok(map.includes("assets/css/site-map.css"));
assert.ok(manifest.includes("assets/css/site-map.css"));
assert.ok(worker.includes('"./assets/css/site-map.css"'));
assert.ok(mapCss.includes(".site-sitemap-group p"));
assert.ok(nav.includes("site-nav-group-description"));
});
