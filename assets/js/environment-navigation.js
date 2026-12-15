(()=>{"use strict";
function environmentNavigation(){
 const body=document.body;
 const page=body?.dataset.environmentPage||body?.dataset.routeFamily||"";
 if(!page||body.dataset.environmentNavigation==="ready")return;
 const actions=document.querySelector(".topbar-actions")||document.querySelector(".studio-topbar")||document.querySelector(".topbar");
 const hero=document.querySelector("header.hero");
 const mount=actions||hero;
 if(!mount)return;
 const routes=[
  {group:"شروع",items:[["خانه","./index.html","home"],["مسیرهای یادگیری","./learn.html","learn"],["آکادمی","./academy.html","academy"],["Python","./python.html","python"]]},
  {group:"محیط‌ها",items:[["AI Workspace","./ai-workspace.html","ai-workspace"],["استودیو","./studio.html","studio"],["استودیوی زیرنویس","./subtitle-studio.html","subtitle-studio"],["ابزارها","./tools.html","tools"]]},
  {group:"مطالعه و پروژه",items:[["پروژه‌ها","./projects.html","projects"],["دانش‌نامه","./knowledge.html","knowledge"],["پژوهش","./research.html","research"],["آزمایشگاه","./lab.html","lab"]]},
  {group:"اطلاعات",items:[["ارتباط","./contact.html","contact"],["حریم خصوصی","./privacy.html","privacy"]]}
 ];
 const details=document.createElement("details");
 details.className="environment-navigation";
 details.setAttribute("data-environment-navigation","true");
 const summary=document.createElement("summary");
 summary.setAttribute("aria-label","بازکردن فهرست همهٔ بخش‌های سایت");
 const glyph=document.createElement("span");glyph.className="environment-navigation-glyph";glyph.setAttribute("aria-hidden","true");glyph.textContent="▦";
 const label=document.createElement("span");label.textContent="بخش‌ها";
 summary.append(glyph,label);
 const menu=document.createElement("div");menu.className="environment-navigation-menu";
 const heading=document.createElement("strong");heading.className="environment-navigation-title";heading.textContent="به کدام بخش می‌روی؟";
 const intro=document.createElement("p");intro.className="environment-navigation-intro";intro.textContent="مسیرهای اصلی و محیط‌های تعاملی در یک فهرست.";
 menu.append(heading,intro);
 for(const group of routes){
  const section=document.createElement("section");section.className="environment-navigation-group";
  const title=document.createElement("h2");title.textContent=group.group;
  const list=document.createElement("nav");list.setAttribute("aria-label",group.group);
  for(const [text,href,key] of group.items){
   const link=document.createElement("a");link.href=href;link.textContent=text;
   if(page===key||(page==="academy-content-studio"&&key==="academy"))link.setAttribute("aria-current","page");
   list.append(link);
  }
  section.append(title,list);menu.append(section);
 }
 details.append(summary,menu);
 if(actions){
  if(actions.classList.contains("studio-topbar")){
   const back=actions.querySelector(".studio-back");
   actions.insertBefore(details,back||null);
  }else if(actions.classList.contains("topbar-actions")){
   actions.prepend(details);
  }else{
   const back=actions.querySelector('a[href="./academy.html"],a[href="./index.html"]');
   actions.insertBefore(details,back||actions.firstChild);
  }
 }else{
  const wrap=document.createElement("div");wrap.className="environment-navigation-anchor";wrap.append(details);mount.prepend(wrap);
 }
 const close=()=>{details.open=false};
 document.addEventListener("click",event=>{if(details.open&&!details.contains(event.target))close()});
 details.addEventListener("keydown",event=>{if(event.key==="Escape"&&details.open){event.preventDefault();close();summary.focus()}});
 details.querySelectorAll("a[href]").forEach(link=>link.addEventListener("click",close));
 body.dataset.environmentNavigation="ready";
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",environmentNavigation,{once:true});else environmentNavigation();
})();
