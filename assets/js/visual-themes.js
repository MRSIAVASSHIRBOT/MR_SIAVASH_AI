(()=>{"use strict";const root=document.documentElement;const $=(selector,scope=document)=>scope.querySelector(selector);const $$=(selector,scope=document)=>[...scope.querySelectorAll(selector)];const store={get(key,fallback=null){try{const value=localStorage.getItem(key);return value===null?fallback:value}catch{return fallback}},set(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}};if(!document.querySelector('link[data-visual-themes-css]')){const link=document.createElement("link");link.rel="stylesheet";link.href="./assets/css/visual-themes.css";link.dataset.visualThemesCss="1";document.head.append(link)}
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
theme();})();
