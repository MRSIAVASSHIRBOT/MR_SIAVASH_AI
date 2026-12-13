(()=>{"use strict";const root=document.documentElement,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];const store={get(k,d=null){try{const v=localStorage.getItem(k);return v===null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}};
function theme(){
 const b=$("#themeToggle");
 const choices=[
  {id:"classic",title:"تم اصلی",description:"سبز گرافیتی؛ ساده و حرفه‌ای"},
  {id:"boy",title:"تم پسرونه · مدار",description:"آبی الکتریکی و فیروزه‌ای؛ هندسی و پرانرژی"},
  {id:"girl",title:"تم دخترونه · شکوفه",description:"یاسی و صورتی؛ نرم و درخشان"}
 ];
 const browserColors={
  classic:{dark:"#111820",light:"#f1eee8"},
  boy:{dark:"#0d1724",light:"#edf5f9"},
  girl:{dark:"#1a1422",light:"#fff2f8"}
 };
 let picker=$("#visualThemePicker");
 const syncBrowserTheme=()=>{
  const palette=root.dataset.palette||"classic";
  const mode=root.dataset.theme==="light"?"light":"dark";
  const meta=$('meta[name="theme-color"]');
  if(meta)meta.content=(browserColors[palette]||browserColors.classic)[mode];
 };
 const applyMode=mode=>{
  const light=mode==="light";
  root.dataset.theme=light?"light":"dark";
  if(b){
   b.setAttribute("aria-label",light?"فعال‌کردن تم تیره":"فعال‌کردن تم روشن");
   b.setAttribute("aria-pressed",String(light));
   const i=$("[data-theme-icon]",b);
   if(i)i.textContent=light?"☾":"☼";
  }
  syncBrowserTheme();
 };
 const applyPalette=id=>{
  const palette=choices.some(item=>item.id===id)?id:"classic";
  root.dataset.palette=palette;
  store.set("mrsiavash-palette",palette);
  if(picker){
   picker.querySelectorAll("[data-theme-choice]").forEach(button=>{
    button.setAttribute("aria-pressed",String(button.dataset.themeChoice===palette));
   });
  }
  syncBrowserTheme();
 };
 if(!picker){
  const actions=$(".header-actions");
  if(actions){
   picker=document.createElement("details");
   picker.id="visualThemePicker";
   picker.className="visual-theme-picker";
   const trigger=document.createElement("summary");
   trigger.className="visual-theme-trigger";
   trigger.setAttribute("aria-label","انتخاب هویت بصری سایت");
   const glyph=document.createElement("span");
   glyph.className="visual-theme-trigger-icon";
   glyph.setAttribute("aria-hidden","true");
   glyph.textContent="◈";
   const triggerLabel=document.createElement("span");
   triggerLabel.className="visual-theme-trigger-label";
   triggerLabel.textContent="تم‌ها";
   trigger.append(glyph,triggerLabel);
   const menu=document.createElement("div");
   menu.className="visual-theme-menu";
   menu.setAttribute("role","group");
   menu.setAttribute("aria-label","انتخاب تم سایت");
   const menuTitle=document.createElement("strong");
   menuTitle.className="visual-theme-menu-title";
   menuTitle.textContent="حال‌وهوای سایت را انتخاب کن";
   const menuHint=document.createElement("p");
   menuHint.className="visual-theme-menu-hint";
   menuHint.textContent="انتخابت فقط روی ظاهر سایت اثر می‌گذارد.";
   menu.append(menuTitle,menuHint);
   choices.forEach(item=>{
    const button=document.createElement("button");
    button.type="button";
    button.className="visual-theme-option";
    button.dataset.themeChoice=item.id;
    button.setAttribute("aria-pressed","false");
    const swatch=document.createElement("span");
    swatch.className="visual-theme-swatch visual-theme-swatch--"+item.id;
    swatch.setAttribute("aria-hidden","true");
    const copy=document.createElement("span");
    copy.className="visual-theme-option-copy";
    const title=document.createElement("strong");
    title.textContent=item.title;
    const description=document.createElement("small");
    description.textContent=item.description;
    copy.append(title,description);
    const check=document.createElement("span");
    check.className="visual-theme-check";
    check.setAttribute("aria-hidden","true");
    check.textContent="✓";
    button.append(swatch,copy,check);
    button.addEventListener("click",()=>{
     applyPalette(item.id);
     picker.open=false;
     trigger.focus();
    });
    menu.append(button);
   });
   picker.append(trigger,menu);
   actions.insertBefore(picker,b||actions.firstChild);
   document.addEventListener("click",event=>{
    if(picker&&!picker.contains(event.target))picker.open=false;
   });
   document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&picker?.open){
     picker.open=false;
     trigger.focus();
    }
   });
  }
 }
 applyMode(store.get("mrsiavash-theme","dark")==="light"?"light":"dark");
 applyPalette(store.get("mrsiavash-palette","classic"));
 b?.addEventListener("click",()=>{
  const mode=root.dataset.theme==="dark"?"light":"dark";
  applyMode(mode);
  store.set("mrsiavash-theme",mode);
 });
}
function navigation(){
 const toggle=$("#menuToggle");
 if(!toggle)return;
 let pending,initialized=false;
 const load=()=>pending||(pending=new Promise((resolve,reject)=>{
  if(!document.querySelector('link[data-site-navigation-css]')){
   const link=document.createElement("link");
   link.rel="stylesheet";link.href="./assets/css/site-navigation.css";link.dataset.siteNavigationCss="1";
   link.onerror=()=>console.error("Site navigation stylesheet failed to load");
   document.head.append(link);
  }
  if(window.initSiteNavigation)return resolve();
  const script=document.createElement("script");
  script.src="./assets/js/site-navigation.js";script.async=true;
  script.onload=resolve;script.onerror=reject;document.head.append(script);
 }).then(()=>{if(!initialized){window.initSiteNavigation?.();initialized=true}}).catch(error=>{pending=null;console.error("Site navigation bootstrap failed",error)}));
 const warm=()=>{void load()};
 toggle.addEventListener("pointerenter",warm,{once:true});
 toggle.addEventListener("focus",warm,{once:true});
 toggle.addEventListener("click",async()=>{if(initialized)return;await load();window.openSiteNavigation?.()});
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