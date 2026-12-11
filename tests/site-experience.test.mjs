import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read=p=>readFile(new URL("../"+p,import.meta.url),"utf8");
const [home,map,css,js,nav,sitemap,index,worker,manifest]=await Promise.all([
"index.html","site-map.html","assets/css/public-design-system.css","assets/js/site-experience.js",
"assets/js/site-navigation.js","sitemap.xml","agent-index.json","sw.js","scripts/verify-pages-publication.mjs"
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
assert.match(js,/siteSearchDialog/);assert.match(js,/search-index\\.json/);assert.match(js,/Control\\+K Meta\\+K/);assert.match(js,/site-breadcrumb/);assert.match(js,/site-experience-footer/);assert.match(js,/siteBackToTop/);
assert.match(css,/site-search-dialog/);assert.match(css,/site-breadcrumb/);assert.match(css,/site-experience-footer-grid/);
});
test("shared CSS covers Persian typography, small screens, reduced motion, print and forced colors",()=>{
assert.match(css,/font-size:\\s*clamp\\(16px/);assert.match(css,/@media\\s*\\(max-width:\\s*380px\\)/);assert.match(css,/prefers-reduced-motion:\\s*reduce/);assert.match(css,/@media print/);assert.match(css,/forced-colors:\\s*active/);
});
test("new shared routes are cached offline in service worker v89",()=>{
assert.match(worker,/CACHE_NAME = CACHE_PREFIX \+ "v89"/);for(const p of ["./site-map.html","./og-image.svg","./assets/js/site-experience.js"])assert.ok(worker.includes('"'+p+'"'),p);assert.match(nav,/site-map\.html/);
});