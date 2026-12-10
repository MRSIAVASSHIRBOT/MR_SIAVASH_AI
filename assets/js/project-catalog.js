function projectCatalog(){
 const style=document.createElement("link");
 style.rel="stylesheet";style.href="./assets/css/project-catalog.css";style.dataset.projectCatalogCss="1";
 document.head.append(style);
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

projectCatalog();
