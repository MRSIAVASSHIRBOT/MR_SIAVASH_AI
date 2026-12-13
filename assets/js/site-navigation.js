const $=(selector,root=document)=>root.querySelector(selector);

function navigation(){
 const nav=$("#mainNav");
 const header=$(".site-header");
 if(!nav||!header)return;
 const page=document.body?.dataset.page||"";
 const groups=[
  {title:"شروع و کشف",description:"از صفحهٔ اصلی شروع کن یا موضوعی تازه برای کاوش پیدا کن.",items:[
   ["خانه","./index.html","home"],["نقشهٔ کامل سایت","./site-map.html","site-map"],["دانش‌نامه","./knowledge.html","knowledge"],["پژوهش و یادداشت‌ها","./research.html","research"]
  ]},
  {title:"یادگیری و مهندسی",description:"مسیرهای آموزشی و شاخه‌های اصلی دانش فنی.",items:[
   ["مسیرهای یادگیری","./learn.html","learn"],["آکادمی یادگیری","./academy.html","academy"],["دورهٔ Python","./python.html","python"],["مهندسی هوش مصنوعی","./ai-engineering.html","ai-engineering"],["مهندسی نرم‌افزار","./software-engineering.html","software-engineering"],["امنیت سایبری","./cybersecurity.html","cybersecurity"]
  ]},
  {title:"ساخت و خلق",description:"از ایده و گفت‌وگو تا محتوا، نمونه‌کار و خروجی.",items:[
   ["AI Workspace","./ai-workspace.html","ai-workspace"],["محتوای منتشرشده","./content.html","content"],["استودیو و نمونه‌کارها","./studio.html","studio"],["استودیوی زیرنویس","./subtitle-studio.html","subtitle-studio"],["استودیوی محتوای آموزشی","./academy-content-studio.html","academy-content-studio"]
  ]},
  {title:"ابزار و آزمایش",description:"ابزارهای فنی، محیط آزمایش و رابط عامل‌ها.",items:[
   ["فهرست ابزارها","./tools.html","tools"],["کارگاه JSON","./json-workbench.html","json-workbench"],["آزمایشگاه فنی","./lab.html","lab"],["رابط عامل‌ها UAI","./agent.html","agent"]
  ]},
  {title:"پروژه، پروفایل و ارتباط",description:"محصولات در حال ساخت، هویت عمومی و راه‌های ارتباط.",items:[
   ["پروژه‌ها","./projects.html","projects"],["پروفایل دیجیتال","./identity.html","identity"],["دستیار تلگرام","https://t.me/MR_SIAVASH_EL_AI_BOT","telegram"],["ارتباط","./contact.html","contact"],["حریم خصوصی","./privacy.html","privacy"]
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
  const description=document.createElement("p");
  description.className="site-nav-group-description";
  description.textContent=group.description;
  const list=document.createElement("nav");
  list.setAttribute("aria-label",group.title);
  list.className="site-nav-group-links";
  list.replaceChildren(...group.items.map(makeLink));
  section.append(title,description,list);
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
  setTimeout(()=>closeButton.focus(),0);
 };
 window.openSiteNavigation=open;
 window.closeSiteNavigation=close;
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

window.initSiteNavigation=navigation;
