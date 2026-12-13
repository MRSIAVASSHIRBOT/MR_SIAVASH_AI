(()=>{"use strict";const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];const store={get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}};
function theme(){
 const b=$("#themeToggle"),palette=store.get("mrsiavash-palette","classic");
 const colors={classic:{dark:"#111820",light:"#f1eee8"},boy:{dark:"#0d1724",light:"#edf5f9"},girl:{dark:"#1a1422",light:"#fff2f8"}};
 root.dataset.palette=["classic","boy","girl"].includes(palette)?palette:"classic";
 if(root.dataset.palette!=="classic"&&!document.querySelector('link[data-visual-themes-css]')){
  const link=document.createElement("link");link.rel="stylesheet";link.href="./assets/css/"+"visual-themes.css";link.dataset.visualThemesCss="1";document.head.append(link);
 }
 const syncBrowser=()=>{const meta=$('meta[name="theme-color"]');if(meta)meta.content=(colors[root.dataset.palette]||colors.classic)[root.dataset.theme==="light"?"light":"dark"]};
 const applyMode=mode=>{
  const light=mode==="light";root.dataset.theme=light?"light":"dark";
  if(b){b.setAttribute("aria-label",light?"فعال‌کردن تم تیره":"فعال‌کردن تم روشن");b.setAttribute("aria-pressed",String(light));const icon=$("[data-theme-icon]",b);if(icon)icon.textContent=light?"☾":"☼"}
  syncBrowser();
 };
 applyMode(store.get("mrsiavash-theme","dark")==="light"?"light":"dark");
 b?.addEventListener("click",()=>{const mode=root.dataset.theme==="dark"?"light":"dark";applyMode(mode);store.set("mrsiavash-theme",mode)});
 const actions=$(".header-actions");
 if(!actions||$("#visualThemeLoad"))return;
 const trigger=document.createElement("button");trigger.type="button";trigger.id="visualThemeLoad";trigger.className="icon-button";trigger.setAttribute("aria-label","انتخاب تم سایت");trigger.title="انتخاب تم";
 const glyph=document.createElement("span");glyph.setAttribute("aria-hidden","true");glyph.textContent="◈";trigger.append(glyph);
 actions.insertBefore(trigger,b||actions.firstChild);
 trigger.addEventListener("click",()=>{
  if(trigger.disabled)return;
  trigger.disabled=true;
  const script=document.createElement("script");script.src="./assets/js/"+"visual-themes.js";script.async=true;script.dataset.visualThemes="1";
  script.onload=()=>{
   const picker=$("#visualThemePicker");
   if(picker){trigger.remove();picker.open=true;picker.querySelector("summary")?.focus()}
   else{trigger.disabled=false;script.remove()}
  };
  script.onerror=()=>{trigger.disabled=false;script.remove()};
  document.head.append(script);
 });
}
function navigation(){
 const toggle=$("#menuToggle");
 if(!toggle)return;
 let pending,initialized=false;
 const load=()=>pending||(pending=new Promise((resolve,reject)=>{
  root.classList.add("site-navigation-loading");
  const ensureScript=()=>{
   if(window.initSiteNavigation)return resolve();
   let script=document.querySelector('script[data-site-navigation-script]');
   if(script){
    script.addEventListener("load",resolve,{once:true});
    script.addEventListener("error",reject,{once:true});
    return;
   }
   script=document.createElement("script");
   script.src="./assets/js/site-navigation.js";
   script.async=true;
   script.dataset.siteNavigationScript="1";
   script.onload=resolve;
   script.onerror=reject;
   document.head.append(script);
  };
  let link=document.querySelector('link[data-site-navigation-css]');
  if(link?.sheet){ensureScript();return}
  if(!link){
   link=document.createElement("link");
   link.rel="stylesheet";
   link.href="./assets/css/site-navigation.css";
   link.dataset.siteNavigationCss="1";
   link.onload=ensureScript;
   link.onerror=ensureScript;
   document.head.append(link);
  }else{
   link.addEventListener("load",ensureScript,{once:true});
   link.addEventListener("error",ensureScript,{once:true});
  }
 }).then(()=>{
  if(!initialized&&window.initSiteNavigation){
   window.initSiteNavigation();
   initialized=true;
  }
  root.classList.remove("site-navigation-loading");
 }).catch(error=>{
  root.classList.remove("site-navigation-loading");
  pending=null;
  console.error("Site navigation bootstrap failed",error);
 }));
 const warm=()=>{void load()};
 toggle.addEventListener("pointerenter",warm,{once:true});
 toggle.addEventListener("focus",warm,{once:true});
 toggle.addEventListener("click",async()=>{
  if(initialized)return;
  await load();
  window.openSiteNavigation?.();
 });
 // Initialize the shared navigation immediately so mobile never displays
 // the unenhanced multi-row fallback while waiting for the first tap.
 void load();
}
function projectCatalog(){
 if(!document.querySelector("[data-project-status]"))return;
 const script=document.createElement("script");
 script.src="./assets/js/project-catalog.js";script.async=true;
 document.head.append(script);
}
function year(){const y=$("#currentYear");if(y)y.textContent=new Intl.DateTimeFormat("fa-IR-u-nu-latn",{year:"numeric"}).format(new Date())}
function reveal(){const els=$$("[data-reveal]");if(!("IntersectionObserver"in window)||matchMedia("(prefers-reduced-motion: reduce)").matches){els.forEach(e=>e.classList.add("is-visible"));return}root.classList.add("js-ready");const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("is-visible");io.unobserve(e.target)}}),{threshold:.08,rootMargin:"0px 0px -25px 0px"});els.forEach(e=>io.observe(e))}
function progress(){const checks=$$("[data-track][data-lesson]");const update=track=>{const group=checks.filter(c=>c.dataset.track===track),done=group.filter(c=>c.checked).length,total=group.length,pct=total?Math.round(done/total*100):0,card=$('[data-progress-group="'+CSS.escape(track)+'"]');if(!card)return;const fill=$("[data-progress-fill]",card),value=$("[data-progress-value]",card),count=$("[data-progress-count]",card),bar=$('[role="progressbar"]',card);if(fill)fill.style.width=pct+"%";if(value)value.textContent=done===0?"شروع نشده":pct.toLocaleString("fa-IR")+"٪";if(count)count.textContent=done===0?"هنوز مرحله‌ای ثبت نشده":done.toLocaleString("fa-IR")+" از "+total.toLocaleString("fa-IR")+" مرحله";if(bar)bar.setAttribute("aria-valuenow",String(pct))};checks.forEach(c=>{const key="mrsiavash-progress-"+c.dataset.track;try{const saved=JSON.parse(store.get(key,"[]"));c.checked=Array.isArray(saved)&&saved.includes(c.dataset.lesson)}catch{c.checked=false}c.addEventListener("change",()=>{const track=c.dataset.track,key="mrsiavash-progress-"+track,done=checks.filter(x=>x.dataset.track===track&&x.checked).map(x=>x.dataset.lesson);const ok=store.set(key,JSON.stringify(done)),s=$("[data-progress-status]");if(s)s.textContent=ok?"پیشرفت در این مرورگر ذخیره شد.":"ذخیره‌سازی مرورگر در دسترس نیست.";update(track)})});[...new Set(checks.map(c=>c.dataset.track))].forEach(update)}
function normalize(v){return v.toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ").trim()}
function knowledge(){const input=$("#knowledgeSearch"),filters=$$("[data-category-filter]"),articles=$$(".article[data-category]");if(!input||!articles.length)return;let category="all";const apply=()=>{const q=normalize(input.value);let visible=0;articles.forEach(a=>{const show=(category==="all"||a.dataset.category===category)&&(!q||normalize(a.textContent).includes(q));a.hidden=!show;if(show)visible++});const empty=$("#knowledgeEmpty"),count=$("#knowledgeResultCount");if(empty)empty.hidden=visible!==0;if(count)count.textContent=visible.toLocaleString("fa-IR")+" مطلب"};input.addEventListener("input",apply);filters.forEach(b=>b.addEventListener("click",()=>{category=b.dataset.categoryFilter;filters.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));apply()}));apply()}
function siteExperience(){if(document.querySelector("script[data-site-experience]"))return;const s=document.createElement("script");s.src="./assets/js/site-experience.js";s.async=true;s.dataset.siteExperience="1";document.head.append(s)}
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
serviceWorker();theme();navigation();projectCatalog();year();reveal();progress();knowledge();privacyAnalytics();siteExperience()})();