const $=(selector,root=document)=>root.querySelector(selector);

function navigation(){
 const nav=$("#mainNav");
 const header=$(".site-header");
 if(!nav||!header)return;
 const page=document.body?.dataset.page||"";
 const groups=[
  {title:"مسیرهای اصلی",items:[
   ["خانه","./index.html","home"],
   ["نقشهٔ سایت","./site-map.html","site-map"],
   ["یادگیری","./learn.html","learn"],
   ["پروژه‌ها","./projects.html","projects"],
   ["دانش‌نامه","./knowledge.html","knowledge"]
  ]},
  {title:"محیط‌ها و ابزارها",items:[
   ["ابزارها","./tools.html","tools"],
   ["محتوا و استودیو","./content.html","content"],
   ["AI Workspace","./ai-workspace.html","ai-workspace"],
   ["رابط عامل‌ها UAI","./agent.html","agent"]
  ]},
  {title:"پژوهش و مهندسی",items:[
   ["پژوهش","./research.html","research"],
   ["مهندسی هوش مصنوعی","./ai-engineering.html","ai-engineering"],
   ["مهندسی نرم‌افزار","./software-engineering.html","software-engineering"],
   ["امنیت سایبری","./cybersecurity.html","cybersecurity"],
   ["آزمایشگاه فنی","./lab.html","lab"]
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
  if(restoreFocus)toggle.focus({preventScroll:true});
 };
 const open=()=>{
  drawer.inert=false;
  drawer.setAttribute("aria-hidden","false");
  scrim.hidden=false;
  drawer.classList.add("is-open");
  toggle.setAttribute("aria-expanded","true");
  toggle.setAttribute("aria-label","بستن فهرست بخش‌ها");
  document.body.classList.add("site-menu-open");
  // Flush visibility, then retry after the browser has committed the opening frame.
  void drawer.offsetWidth;
  const focusCloseControl=()=>{
   if(drawer.classList.contains("is-open"))closeButton.focus({preventScroll:true});
  };
  focusCloseControl();
  if(document.activeElement!==closeButton)requestAnimationFrame(focusCloseControl);
 };
 window.openSiteNavigation=open;
 window.closeSiteNavigation=close;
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
  if(!items.length){event.preventDefault();closeButton.focus({preventScroll:true});return}
  const first=items[0],last=items[items.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 });
 document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&drawer.classList.contains("is-open")){event.preventDefault();close()}
 });
 document.documentElement.classList.add("site-navigation-ready");
}


function environmentNavigation(){
 const body=document.body;
 const page=body?.dataset.environmentPage||body?.dataset.routeFamily||"";
 if(!page||body.dataset.environmentNavigation==="ready")return;
 const actions=document.querySelector(".topbar-actions,.studio-topbar,.topbar");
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

window.initSiteNavigation=navigation;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",environmentNavigation,{once:true});else environmentNavigation();
