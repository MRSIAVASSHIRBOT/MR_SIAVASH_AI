(() => {
"use strict";
const root=document.documentElement;
if(root.dataset.siteExperience==="ready")return;
root.dataset.siteExperience="ready";
document.body.classList.add("site-experience");
const $=(s,r=document)=>r.querySelector(s);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const norm=v=>String(v||"").toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u064b-\u065f\u0670]/g,"").replace(/\u200c/g," ").replace(/\s+/g," ").trim();
function compactFallbackNav(){
 const nav=$("#mainNav");if(!nav||nav.children.length<=5)return;
 const page=document.body.dataset.page||"";
 const routes=[["خانه","./index.html","home"],["آموزش","./learn.html","learn"],["پروژه‌ها","./projects.html","projects"],["دانش‌نامه","./knowledge.html","knowledge"],["ابزارها","./tools.html","tools"]];
 nav.replaceChildren(...routes.map(([label,href,key])=>{const a=make("a","nav-link",label);a.href=href;if(page===key)a.setAttribute("aria-current","page");return a}));
}
function breadcrumb(){
 const main=$("main#main,main");if(!main||["home","404"].includes(document.body.dataset.page)||$(".site-breadcrumb",main))return;
 const h=$("h1",main);if(!h)return;
 const nav=make("nav","site-breadcrumb");nav.setAttribute("aria-label","مسیر صفحه");
 const ol=make("ol","site-breadcrumb-list"),li=make("li","site-breadcrumb-item"),a=make("a","","خانه");
 a.href="./index.html";li.append(a);
 const cur=make("li","site-breadcrumb-item site-breadcrumb-current"),span=make("span","",h.textContent.trim());
 span.setAttribute("aria-current","page");cur.append(span);ol.append(li,cur);nav.append(ol);main.prepend(nav);
}
const fallback=[
 {title:"مسیرهای یادگیری",description:"آموزش مرحله‌ای و تمرین پروژه‌محور",href:"./learn.html",terms:["آموزش","یادگیری","پایتون"]},
 {title:"پروژه‌ها",description:"پروژه‌های اصلی و جانبی",href:"./projects.html",terms:["پروژه","گیت‌هاب"]},
 {title:"دانش‌نامه",description:"یادداشت‌ها و راهنماهای فنی",href:"./knowledge.html",terms:["دانش","راهنما"]},
 {title:"ابزارها",description:"ابزارهای آموزشی و کاربردی",href:"./tools.html",terms:["ابزار","تولید محتوا"]},
 {title:"نقشهٔ کامل سایت",description:"فهرست انسانی همهٔ صفحات عمومی",href:"./site-map.html",terms:["نقشه","صفحات","فهرست"]}
];
function search(){
 const actions=$(".header-actions,.topbar-actions,.studio-actions");if(!actions||$("#siteSearchDialog"))return;
 const trigger=make("button","site-search-trigger","⌕");trigger.type="button";trigger.setAttribute("aria-label","جست‌وجو در کل سایت");trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-controls","siteSearchDialog");trigger.setAttribute("aria-keyshortcuts","Control+K Meta+K");trigger.title="جست‌وجو در کل سایت · Ctrl K";actions.insertBefore(trigger,actions.firstChild);
 const dialog=make("dialog","site-search-dialog");dialog.id="siteSearchDialog";dialog.setAttribute("aria-labelledby","siteSearchTitle");
 const header=make("div","site-search-head"),wrap=make("div","");
 wrap.append(make("span","site-search-kicker","جست‌وجوی سراسری"));
 const h=make("h2","","دنبال چه چیزی می‌گردی؟");h.id="siteSearchTitle";wrap.append(h);
 const close=make("button","site-search-close","×");close.type="button";close.setAttribute("aria-label","بستن جست‌وجو");header.append(wrap,close);
 const label=make("label","site-search-label","عبارت جست‌وجو"),input=make("input","site-search-input");input.id="siteSearchInput";input.type="search";input.maxLength=120;input.autocomplete="off";input.placeholder="مثلاً پایتون، هوش مصنوعی، پروژه یا Linux";label.htmlFor=input.id;
 const status=make("p","site-search-status","برای شروع، یک عبارت بنویس.");status.id="siteSearchStatus";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
 const results=make("div","site-search-results");results.id="siteSearchResults";results.setAttribute("role","list");
 dialog.append(header,label,input,status,results,make("p","site-search-hint","برای بستن، کلید Escape را بزن."));document.body.append(dialog);
 let items=fallback,loaded=false,previous=null;
 async function load(){if(loaded)return;loaded=true;try{const r=await fetch("./search-index.json",{credentials:"same-origin",cache:"force-cache"});if(!r.ok)throw Error();const d=await r.json();if(Array.isArray(d.items))items=d.items.filter(x=>x&&typeof x.title==="string"&&typeof x.href==="string")}catch{status.textContent="فهرست کامل در دسترس نیست؛ مسیرهای اصلی نمایش داده می‌شوند."}}
 function render(value){const q=norm(value);results.replaceChildren();if(!q){status.textContent="عنوان، موضوع یا واژهٔ کلیدی را وارد کن.";return}
  const ranked=items.map(item=>{const title=norm(item.title),desc=norm(item.description||item.summary||""),terms=norm(Array.isArray(item.terms)?item.terms.join(" "):"");let score=0;if(title===q)score+=12;if(title.includes(q))score+=8;if(terms.includes(q))score+=5;if(desc.includes(q))score+=3;for(const w of q.split(" ").filter(Boolean)){if(title.includes(w))score+=2;else if(terms.includes(w))score++;else if(desc.includes(w))score+=.5}return{item,score}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,10);
  if(!ranked.length){status.textContent="نتیجه‌ای پیدا نشد. عبارت کوتاه‌تر یا واژهٔ دیگری را امتحان کن.";return}
  status.textContent=ranked.length.toLocaleString("fa-IR")+" نتیجهٔ مرتبط";
  for(const entry of ranked){let url;try{url=new URL(entry.item.href,document.baseURI)}catch{continue}if(!["http:","https:"].includes(url.protocol)||url.origin!==location.origin)continue;
   const a=make("a","site-search-result"),strong=make("strong","",entry.item.title),desc=make("span","",entry.item.description||entry.item.summary||"");a.href=entry.item.href;a.setAttribute("role","listitem");a.append(strong,desc);a.addEventListener("click",()=>{if(dialog.open)dialog.close()});results.append(a)}
 }
 async function open(){previous=document.activeElement;if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");await load();render(input.value);input.focus()}
 trigger.addEventListener("click",open);close.addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener("close",()=>{if(previous&&previous.focus)previous.focus()});
 input.addEventListener("input",()=>render(input.value));
 document.addEventListener("keydown",e=>{const t=e.target,editing=t instanceof HTMLElement&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();open()}else if(e.key==="/"&&!editing&&!dialog.open){e.preventDefault();open()}});
}
function footer(){
 let f=$("footer");if(!f){f=make("footer","site-footer");document.body.append(f)}if($(".site-experience-footer",f))return;
 const panel=make("section","site-experience-footer");panel.setAttribute("aria-label","دسترسی‌های پایانی سایت");
 const groups=[
  {title:"شروع و یادگیری",links:[["خانه","./index.html"],["مسیرهای یادگیری","./learn.html"],["پروژه‌ها","./projects.html"],["دانش‌نامه","./knowledge.html"]]},
  {title:"ساخت و ابزار",links:[["ابزارها","./tools.html"],["AI Workspace","./ai-workspace.html"],["رابط عامل‌ها UAI","./agent.html"],["محتوای منتشرشده","./content.html"]]},
  {title:"درباره و راهنما",links:[["پروفایل دیجیتال","./identity.html"],["ارتباط","./contact.html"],["حریم خصوصی","./privacy.html"],["نقشهٔ همهٔ صفحات","./site-map.html"]]}
 ];
 const grid=make("div","site-experience-footer-grid");
 for(const group of groups){const sec=make("section","site-experience-footer-group");sec.append(make("h2","",group.title));const nav=make("nav","");nav.setAttribute("aria-label",group.title);for(const [label,href] of group.links){const a=make("a","",label);a.href=href;nav.append(a)}sec.append(nav);grid.append(sec)}
 const meta=make("div","site-experience-footer-meta");meta.append(make("p","","نسخهٔ عمومی و تغییرات فنی را از منبع اصلی دنبال کن."));
 const commits=make("a","","تاریخچهٔ تغییرات در GitHub ↗");commits.href="https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/commits/main";commits.target="_blank";commits.rel="noopener noreferrer";
 const sitemap=make("a","","نقشهٔ سایت");sitemap.href="./site-map.html";meta.append(commits,sitemap);panel.append(grid,meta);f.append(panel);
}
function backToTop(){
 if($("#siteBackToTop"))return;const b=make("button","site-back-to-top","↑");b.id="siteBackToTop";b.type="button";b.setAttribute("aria-label","بازگشت به بالای صفحه");b.hidden=true;document.body.append(b);let frame=0;
 const update=()=>{if(frame)return;frame=requestAnimationFrame(()=>{frame=0;b.hidden=window.scrollY<520})};window.addEventListener("scroll",update,{passive:true});
 b.addEventListener("click",()=>window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"}));update();
}
function semantics(){
 document.querySelectorAll('a[target="_blank"]').forEach(a=>{a.relList.add("noopener");a.relList.add("noreferrer")});
 document.querySelectorAll('input[type="email"]:not([autocomplete])').forEach(x=>x.autocomplete="email");
 document.querySelectorAll('input[type="tel"]:not([autocomplete])').forEach(x=>x.autocomplete="tel");
 document.querySelectorAll('input[type="search"]:not([autocomplete])').forEach(x=>x.autocomplete="off");
 document.querySelectorAll("pre code[class]").forEach(x=>{if(!x.hasAttribute("dir"))x.dir="ltr"});
 document.querySelectorAll("img").forEach(img=>{if(!img.hasAttribute("decoding"))img.decoding="async";if(!img.hasAttribute("loading")&&!img.closest(".hero,.hero-art"))img.loading="lazy"});
 const empty=$("#contentEmpty");if(empty&&!$("a",empty)){const p=make("p","","کتابخانه فقط مطالب منتشرشده و تأییدشده را نشان می‌دهد. ممکن است هنوز محتوایی برای این فیلتر منتشر نشده باشد.");const a=make("a","content-empty-action","بازگشت به صفحهٔ اصلی");a.href="./index.html";empty.append(p,a)}
 const toolsEmpty=$("#toolsEmpty");if(toolsEmpty){toolsEmpty.classList.add("empty-state");if(!$(".tools-empty-action",toolsEmpty)){const p=make("p","","ابزاری با این عبارت یا دسته‌بندی پیدا نشد. فهرست را پاک کن تا همهٔ ابزارهای موجود دوباره نمایش داده شوند.");const reset=make("button","content-empty-action tools-empty-action","نمایش همهٔ ابزارها");reset.type="button";reset.addEventListener("click",()=>{const input=$("#toolsSearch");if(input){input.value="";input.dispatchEvent(new Event("input",{bubbles:true}))}const all=$('[data-tool-filter="all"]');all?.click()});toolsEmpty.append(p,reset)}}
}
function init(){compactFallbackNav();breadcrumb();search();footer();backToTop();semantics()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();