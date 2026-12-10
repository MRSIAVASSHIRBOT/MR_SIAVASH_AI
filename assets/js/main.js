(()=>{"use strict";const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];const store={get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}};
function theme(){const b=$("#themeToggle"),saved=store.get("mrsiavash-theme","dark");const apply=t=>{const light=t==="light";root.dataset.theme=light?"light":"dark";if(b){b.setAttribute("aria-label",light?"فعال‌کردن تم تیره":"فعال‌کردن تم روشن");b.setAttribute("aria-pressed",String(light));const i=$("[data-theme-icon]",b);if(i)i.textContent=light?"☾":"☼"}const m=$('meta[name="theme-color"]');if(m)m.content=light?"#f1eee8":"#111820"};apply(saved);b?.addEventListener("click",()=>{const t=root.dataset.theme==="dark"?"light":"dark";apply(t);store.set("mrsiavash-theme",t)})}
function navigation(){
 const nav=$("#mainNav");
 const header=$(".site-header");
 if(!nav||!header)return;
 const page=document.body?.dataset.page||"";
 const groups=[
  {title:"مسیرهای اصلی",items:[
   ["خانه","./index.html","home"],
   ["یادگیری","./learn.html","learn"],
   ["پروژه‌ها","./projects.html","projects"],
   ["دانش‌نامه","./knowledge.html","knowledge"]
  ]},
  {title:"پژوهش و مهندسی",items:[
   ["پژوهش","./research.html","research"],
   ["مهندسی هوش مصنوعی","./ai-engineering.html","ai-engineering"],
   ["مهندسی نرم‌افزار","./software-engineering.html","software-engineering"],
   ["امنیت سایبری","./cybersecurity.html","cybersecurity"],
   ["آزمایشگاه فنی","./lab.html","lab"]
  ]},
  {title:"محیط‌ها و ابزارها",items:[
   ["ابزارها","./tools.html","tools"],
   ["محتوا و استودیو","./content.html","content"],
   ["AI Workspace","./ai-workspace.html","ai-workspace"],
   ["رابط عامل‌ها UAI","./agent.html","agent"]
  ]},
  {title:"پروفایل و ارتباط",items:[
   ["پروفایل دیجیتال","./identity.html","identity"],
   ["دستیار تلگرام","https://t.me/MR_SIAVASH_EL_AI_BOT","telegram"],
   ["ارتباط","./contact.html","contact"],
   ["حریم خصوصی","./privacy.html","privacy"]
  ]}
 ];
 const makeLink=([label,href,key])=>{
  const a=document.createElement("a");
  a.className="nav-link";
  a.href=href;
  a.dataset.navKey=key;
  a.textContent=label;
  if(key==="telegram"){a.target="_blank";a.rel="noopener noreferrer"}
  if(page===key)a.setAttribute("aria-current","page");
  return a;
 };
 const primaryKeys=new Set(["home","learn","projects","knowledge","tools"]);
 const primary=groups.flatMap(group=>group.items).filter(item=>primaryKeys.has(item[2]));
 nav.replaceChildren(...primary.map(makeLink));
 let toggle=$("#menuToggle");
 const actions=$(".header-actions",header);
 if(!toggle&&actions){
  toggle=document.createElement("button");
  toggle.type="button";
  toggle.id="menuToggle";
  toggle.className="menu-toggle";
  actions.append(toggle);
 }
 if(!toggle)return;
 toggle.type="button";
 toggle.classList.add("menu-toggle");
 toggle.setAttribute("aria-controls","siteNavDrawer");
 toggle.setAttribute("aria-expanded","false");
 toggle.setAttribute("aria-label","بازکردن فهرست بخش‌ها");
 const toggleIcon=document.createElement("span");
 toggleIcon.className="menu-toggle-icon";
 toggleIcon.setAttribute("aria-hidden","true");
 toggleIcon.textContent="▦";
 const toggleLabel=document.createElement("span");
 toggleLabel.className="menu-toggle-label";
 toggleLabel.textContent="بخش‌ها";
 toggle.replaceChildren(toggleIcon,toggleLabel);

 const existing=$("#siteNavDrawer");
 const existingScrim=$("#siteNavScrim");
 existing?.remove();
 existingScrim?.remove();
 const scrim=document.createElement("button");
 scrim.type="button";
 scrim.id="siteNavScrim";
 scrim.className="site-nav-scrim";
 scrim.setAttribute("aria-label","بستن فهرست بخش‌ها");
 scrim.hidden=true;

 const drawer=document.createElement("aside");
 drawer.id="siteNavDrawer";
 drawer.className="site-nav-drawer";
 drawer.setAttribute("role","dialog");
 drawer.setAttribute("aria-modal","true");
 drawer.setAttribute("aria-labelledby","siteNavDrawerTitle");
 drawer.setAttribute("aria-hidden","true");
 drawer.inert=true;

 const drawerHeader=document.createElement("div");
 drawerHeader.className="site-nav-drawer-header";
 const headingWrap=document.createElement("div");
 const eyebrow=document.createElement("span");
 eyebrow.className="site-nav-drawer-eyebrow";
 eyebrow.textContent="MR / NAVIGATION";
 const heading=document.createElement("h2");
 heading.id="siteNavDrawerTitle";
 heading.textContent="به کدام بخش می‌رویم؟";
 headingWrap.append(eyebrow,heading);
 const closeButton=document.createElement("button");
 closeButton.type="button";
 closeButton.className="site-nav-close";
 closeButton.setAttribute("aria-label","بستن فهرست بخش‌ها");
 closeButton.textContent="×";
 drawerHeader.append(headingWrap,closeButton);

 const intro=document.createElement("p");
 intro.className="site-nav-drawer-intro";
 intro.textContent="مسیرها بر اساس کاری که می‌خواهی انجام بدهی دسته‌بندی شده‌اند.";
 const groupGrid=document.createElement("div");
 groupGrid.className="site-nav-groups";
 for(const group of groups){
  const section=document.createElement("section");
  section.className="site-nav-group";
  const title=document.createElement("h3");
  title.textContent=group.title;
  const list=document.createElement("nav");
  list.setAttribute("aria-label",group.title);
  list.className="site-nav-group-links";
  list.replaceChildren(...group.items.map(makeLink));
  section.append(title,list);
  groupGrid.append(section);
 }
 const drawerFooter=document.createElement("div");
 drawerFooter.className="site-nav-drawer-footer";
 const footerText=document.createElement("span");
 footerText.textContent="یادگیری · ساختن · راستی‌آزمایی";
 const footerLink=makeLink(["دستیار تلگرام","https://t.me/MR_SIAVASH_EL_AI_BOT","telegram"]);
 footerLink.classList.add("site-nav-telegram");
 drawerFooter.append(footerText,footerLink);
 drawer.append(drawerHeader,intro,groupGrid,drawerFooter);
 document.body.append(scrim,drawer);

 const focusable=()=>[closeButton,...drawer.querySelectorAll("a[href],button:not([disabled]),[tabindex]:not([tabindex='-1'])")].filter(el=>!el.hidden);
 const close=(restoreFocus=true)=>{
  if(!drawer.classList.contains("is-open"))return;
  drawer.classList.remove("is-open");
  drawer.inert=true;
  drawer.setAttribute("aria-hidden","true");
  scrim.hidden=true;
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-label","بازکردن فهرست بخش‌ها");
  document.body.classList.remove("site-menu-open");
  if(restoreFocus)toggle.focus();
 };
 const open=()=>{
  drawer.inert=false;
  drawer.setAttribute("aria-hidden","false");
  scrim.hidden=false;
  drawer.classList.add("is-open");
  toggle.setAttribute("aria-expanded","true");
  toggle.setAttribute("aria-label","بستن فهرست بخش‌ها");
  document.body.classList.add("site-menu-open");
  closeButton.focus();
 };
 toggle.addEventListener("click",()=>drawer.classList.contains("is-open")?close():open());
 closeButton.addEventListener("click",()=>close());
 scrim.addEventListener("click",()=>close());
 drawer.addEventListener("click",event=>{
  const link=event.target.closest("a[href]");
  if(link)close(false);
 });
 drawer.addEventListener("keydown",event=>{
  if(event.key==="Escape"){event.preventDefault();close();return}
  if(event.key!=="Tab")return;
  const items=focusable();
  if(!items.length){event.preventDefault();closeButton.focus();return}
  const first=items[0],last=items[items.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 });
 document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&drawer.classList.contains("is-open")){event.preventDefault();close()}
 });
 document.documentElement.classList.add("site-navigation-ready");
}
function projectCatalog(){
 const nodes=[...document.querySelectorAll("[data-project-status]")];
 if(!nodes.length)return;
 const apply=payload=>{
  if(!payload||payload.schema!=="mrsiavash-ai/project-catalog"||payload.version!==1||!Array.isArray(payload.projects)||payload.projects.length!==4)throw new Error("Invalid project catalog");
  const validIds=new Set(["site","hub","telegram","agent"]);
  const seen=new Set();
  for(const item of payload.projects){
   if(!item||!validIds.has(item.id)||seen.has(item.id)||typeof item.name!=="string"||typeof item.repository_url!=="string"||!item.repository_url.startsWith("https://github.com/MRSIAVASSHIRBOT/")||!item.status||typeof item.status.label!=="string"||!["active","development"].includes(item.status.tone)||typeof item.summary!=="string"||!item.evidence||typeof item.evidence.label!=="string"||typeof item.evidence.short_sha!=="string"||typeof item.evidence.url!=="string"||!item.evidence.url.startsWith(item.repository_url+"/commit/")||typeof item.runtime_note!=="string")throw new Error("Invalid project entry");
   seen.add(item.id);
  }
  if(seen.size!==4)throw new Error("Incomplete project catalog");
  for(const item of payload.projects){
   for(const node of document.querySelectorAll('[data-project-status="'+item.id+'"]')){
    node.textContent=item.status.label;
    node.dataset.statusTone=item.status.tone;
    node.classList.toggle("status-active",item.status.tone==="active");
    node.classList.toggle("status-experimental",item.status.tone==="development");
   }
   for(const node of document.querySelectorAll('[data-project-summary="'+item.id+'"]'))node.textContent=item.summary;
   for(const node of document.querySelectorAll('[data-project-runtime-note="'+item.id+'"]'))node.textContent=item.runtime_note;
   for(const node of document.querySelectorAll('[data-project-repository="'+item.id+'"]')){
    node.href=item.repository_url;
    node.textContent="مخزن GitHub ↗";
    node.target="_blank";
    node.rel="noopener noreferrer";
   }
   for(const node of document.querySelectorAll('[data-project-evidence="'+item.id+'"]')){
    node.href=item.evidence.url;
    node.textContent=item.evidence.label+" · "+item.evidence.short_sha;
    node.target="_blank";
    node.rel="noopener noreferrer";
   }
  }
  document.documentElement.dataset.projectCatalog="loaded";
 };
 fetch("./project-catalog.json",{method:"GET",credentials:"same-origin",cache:"no-cache",headers:{Accept:"application/json"}})
  .then(response=>{if(!response.ok)throw new Error("Project catalog unavailable");const type=response.headers.get("content-type")||"";if(!/^application\/json(?:\s*;|$)/i.test(type))throw new Error("Unexpected catalog content type");return response.text()})
  .then(text=>{if(new TextEncoder().encode(text).byteLength>24*1024)throw new Error("Project catalog too large");apply(JSON.parse(text))})
  .catch(()=>{document.documentElement.dataset.projectCatalog="fallback"});
}
function year(){const y=$("#currentYear");if(y)y.textContent=new Intl.DateTimeFormat("fa-IR-u-nu-latn",{year:"numeric"}).format(new Date())}
function reveal(){const els=$$("[data-reveal]");if(!("IntersectionObserver"in window)||matchMedia("(prefers-reduced-motion: reduce)").matches){els.forEach(e=>e.classList.add("is-visible"));return}root.classList.add("js-ready");const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");io.unobserve(e.target)}}),{threshold:.08,rootMargin:"0px 0px -25px 0px"});els.forEach(e=>io.observe(e))}
function progress(){const checks=$$("[data-track][data-lesson]");const update=track=>{const group=checks.filter(c=>c.dataset.track===track),done=group.filter(c=>c.checked).length,total=group.length,pct=total?Math.round(done/total*100):0,card=$('[data-progress-group="'+CSS.escape(track)+'"]');if(!card)return;const fill=$("[data-progress-fill]",card),value=$("[data-progress-value]",card),count=$("[data-progress-count]",card),bar=$('[role="progressbar"]',card);if(fill)fill.style.width=pct+"%";if(value)value.textContent=done===0?"شروع نشده":pct.toLocaleString("fa-IR")+"٪";if(count)count.textContent=done===0?"هنوز مرحله‌ای ثبت نشده":done.toLocaleString("fa-IR")+" از "+total.toLocaleString("fa-IR")+" مرحله";if(bar)bar.setAttribute("aria-valuenow",String(pct))};checks.forEach(c=>{const key="mrsiavash-progress-"+c.dataset.track;try{const saved=JSON.parse(store.get(key,"[]"));c.checked=Array.isArray(saved)&&saved.includes(c.dataset.lesson)}catch{c.checked=false}c.addEventListener("change",()=>{const track=c.dataset.track,key="mrsiavash-progress-"+track,done=checks.filter(x=>x.dataset.track===track&&x.checked).map(x=>x.dataset.lesson);const ok=store.set(key,JSON.stringify(done)),s=$("[data-progress-status]");if(s)s.textContent=ok?"پیشرفت در این مرورگر ذخیره شد.":"ذخیره‌سازی مرورگر در دسترس نیست.";update(track)})});[...new Set(checks.map(c=>c.dataset.track))].forEach(update)}
function normalize(v){return v.toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ").trim()}
function knowledge(){const input=$("#knowledgeSearch"),filters=$$("[data-category-filter]"),articles=$$(".article[data-category]");if(!input||!articles.length)return;let category="all";const apply=()=>{const q=normalize(input.value);let visible=0;articles.forEach(a=>{const show=(category==="all"||a.dataset.category===category)&&(!q||normalize(a.textContent).includes(q));a.hidden=!show;if(show)visible++});const empty=$("#knowledgeEmpty"),count=$("#knowledgeResultCount");if(empty)empty.hidden=visible!==0;if(count)count.textContent=visible.toLocaleString("fa-IR")+" مطلب"};input.addEventListener("input",apply);filters.forEach(b=>b.addEventListener("click",()=>{category=b.dataset.categoryFilter;filters.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));apply()}));apply()}
function privacyAnalytics(){
 const consentKey="mrsiavash-privacy-analytics-v1";
 const endpoint="https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/analytics/events";
 const routes={home:"home",identity:"identity",learn:"learn",projects:"projects",knowledge:"knowledge",research:"research","ai-engineering":"research","software-engineering":"research",cybersecurity:"research",lab:"research",academy:"academy",python:"python",tools:"tools","json-workbench":"json_workbench",content:"content",studio:"studio","subtitle-studio":"subtitle_studio",contact:"contact",privacy:"privacy"};
 const route=routes[document.body?.dataset.page||""];
 const checkbox=$("#privacyAnalyticsConsent"),save=$("#saveAnalyticsConsent"),status=$("#privacyAnalyticsStatus");
 const read=()=>{try{return localStorage.getItem(consentKey)==="granted"}catch{return false}};
 const write=granted=>{try{localStorage.setItem(consentKey,granted?"granted":"denied");return true}catch{return false}};
 const setStatus=granted=>{if(status)status.textContent=granted?"رضایت فعال است؛ آمار فقط به‌صورت تجمیعی ارسال می‌شود.":"رضایت غیرفعال است؛ هیچ رویدادی ارسال نمی‌شود."};
 const send=(event="page_view",eventRoute=route)=>{if(!eventRoute||!read())return;try{void fetch(endpoint,{method:"POST",mode:"cors",credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",keepalive:true,headers:{"Content-Type":"application/json"},body:JSON.stringify({consent:true,event,route:eventRoute})}).catch(()=>{})}catch{}};
 let consented=read();
 if(checkbox)checkbox.checked=consented;
 setStatus(consented);
 save?.addEventListener("click",()=>{const previous=consented;const next=Boolean(checkbox?.checked);if(!write(next)){if(checkbox)checkbox.checked=false;setStatus(false);if(status)status.textContent="ذخیره انتخاب در این مرورگر ممکن نشد؛ آمار ارسال نمی‌شود.";return}consented=next;setStatus(next);if(next&&!previous)send()});
 if(consented)send();
 document.addEventListener("click",event=>{
  if(route==="tools"&&event.target?.closest?.("[data-tool-card] a"))send("tool_open","tools");
  if(route==="content"&&event.target?.closest?.(".content-card-link"))send("content_open","content");
 });
}
function serviceWorker(){if("serviceWorker"in navigator){navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(()=>{})}}
serviceWorker();theme();navigation();projectCatalog();year();reveal();progress();knowledge();privacyAnalytics()})();