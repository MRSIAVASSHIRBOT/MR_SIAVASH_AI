(()=>{"use strict";const root=document.documentElement;const $=(selector,scope=document)=>scope.querySelector(selector);const store={get(key,fallback=null){try{const value=localStorage.getItem(key);return value===null?fallback:value}catch{return fallback}},set(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}};if(!document.querySelector('link[data-visual-themes-css]')){const link=document.createElement("link");link.rel="stylesheet";link.href="./assets/css/"+"visual-themes.css";link.dataset.visualThemesCss="1";document.head.append(link)}
function theme(){
 const choices=[
  {id:"brand",title:"هویت برند",description:"فیروزه‌ای امضادار؛ مینیمال، دقیق و آینده‌نگر"},
  {id:"masculine",title:"خانوادهٔ مردانه",description:"آبی عمیق و فیروزه‌ای؛ هندسی و پرانرژی"},
  {id:"feminine",title:"خانوادهٔ زنانه",description:"یاسی و ارغوانی؛ لطیف و روشن"},
  {id:"neutral",title:"خانوادهٔ خنثی",description:"گرافیت و نقره‌ای؛ آرام و کم‌کنتراست"}
 ];
 const browserColors={brand:{dark:"#111820",light:"#f1eee8"},masculine:{dark:"#0d1724",light:"#edf5f9"},feminine:{dark:"#1a1422",light:"#fff2f8"},neutral:{dark:"#181a1d",light:"#f3f4f6"}};
 const aliases={classic:"brand",boy:"masculine",girl:"feminine"};
 const syncBrowserTheme=()=>{const palette=root.dataset.palette||"brand",mode=root.dataset.theme==="light"?"light":"dark",meta=$('meta[name="theme-color"]');if(meta)meta.content=(browserColors[palette]||browserColors.brand)[mode]};
 const applyPalette=id=>{const normalized=aliases[id]||id;const palette=choices.some(item=>item.id===normalized)?normalized:"brand";root.dataset.palette=palette;store.set("mrsiavash-palette",palette);if(picker)picker.querySelectorAll("[data-theme-choice]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.themeChoice===palette)));syncBrowserTheme()};
 let picker=$("#visualThemePicker");
 if(!picker){
  const actions=$(".header-actions, .topbar-actions");
  if(actions){
   picker=document.createElement("details");picker.id="visualThemePicker";picker.className="visual-theme-picker";
   const trigger=document.createElement("summary");trigger.className="visual-theme-trigger";trigger.setAttribute("aria-label","انتخاب هویت بصری سایت");
   const glyph=document.createElement("span");glyph.className="visual-theme-trigger-icon";glyph.setAttribute("aria-hidden","true");glyph.textContent="◈";
   const triggerLabel=document.createElement("span");triggerLabel.className="visual-theme-trigger-label";triggerLabel.textContent="تم‌ها";trigger.append(glyph,triggerLabel);
   const menu=document.createElement("div");menu.className="visual-theme-menu";menu.setAttribute("role","group");menu.setAttribute("aria-label","انتخاب تم سایت");
   const menuTitle=document.createElement("strong");menuTitle.className="visual-theme-menu-title";menuTitle.textContent="حال‌وهوای سایت را انتخاب کن";
   const menuHint=document.createElement("p");menuHint.className="visual-theme-menu-hint";menuHint.textContent="انتخابت فقط روی ظاهر سایت اثر می‌گذارد.";menu.append(menuTitle,menuHint);
   choices.forEach(item=>{
    const button=document.createElement("button");button.type="button";button.className="visual-theme-option";button.dataset.themeChoice=item.id;button.setAttribute("aria-pressed","false");
    const swatch=document.createElement("span");swatch.className="visual-theme-swatch visual-theme-swatch--"+item.id;swatch.setAttribute("aria-hidden","true");
    const copy=document.createElement("span");copy.className="visual-theme-option-copy";
    const title=document.createElement("strong");title.textContent=item.title;
    const description=document.createElement("small");description.textContent=item.description;copy.append(title,description);
    const check=document.createElement("span");check.className="visual-theme-check";check.setAttribute("aria-hidden","true");check.textContent="✓";
    button.append(swatch,copy,check);button.addEventListener("click",()=>{applyPalette(item.id);picker.open=false;trigger.focus()});menu.append(button);
   });
   picker.append(trigger,menu);const modeToggle=$("#themeToggle");actions.insertBefore(picker,modeToggle||actions.firstChild);
   document.addEventListener("click",event=>{if(picker&&!picker.contains(event.target))picker.open=false});
   document.addEventListener("keydown",event=>{if(event.key==="Escape"&&picker?.open){picker.open=false;trigger.focus()}});
  }
 }
 applyPalette(store.get("mrsiavash-palette","brand"));
}
theme();})();
