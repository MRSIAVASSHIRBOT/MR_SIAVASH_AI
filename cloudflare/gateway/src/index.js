import { createAssistantProvider } from "./assistant-provider.js";
"use strict";
const SERVICE="mr-siavash-ai-gateway";
const METHODS=new Set(["GET","POST","PATCH"]);
const HEADERS=new Set(["content-type","authorization","x-request-id","idempotency-key"]);
const CATEGORIES=new Set(["question","suggestion","complaint","bug","other"]);
const STATUSES=new Set(["open","in_progress","waiting_user","resolved"]);
const REQUEST_ID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const requestIdFor=req=>{const supplied=req.headers.get("X-Request-ID")||"";return REQUEST_ID_PATTERN.test(supplied)?supplied.toLowerCase():crypto.randomUUID();};
const FAQ=[
{title:"معرفی سایت",text:"MR_SIAVASH_AI یک اکوسیستم ماژولار برای یادگیری، توسعه نرم‌افزار، امنیت دفاعی، هوش مصنوعی و خلق محتواست.",href:"./index.html#home",keywords:"سایت معرفی خانه اکوسیستم"},
{title:"آموزش پایتون",text:"دوره پایتون مقدماتی شامل ۱۲ درس فارسی است: شروع کار، دستورها و کامنت‌ها، متغیرها و انواع داده، ورودی و تبدیل نوع، عملگرها، شرط‌ها، حلقه for، حلقه while، لیست‌ها، دیکشنری‌ها، توابع، مدیریت خطا و پروژه پایانی. مثال‌ها برای Python 3 هستند و خروجی مورد انتظار و تمرین دارند. پیشرفت در مرورگر ذخیره می‌شود. سایت کد را اجرا نمی‌کند؛ برای اجرا Python 3 را نصب کن.",href:"./python.html",keywords:"python پایتون آموزش مقدماتی برنامه نویسی درس"},
{title:"ماژول‌ها",text:"در بخش ماژول‌ها می‌توانی فهرست قابلیت‌ها را مرور و جزئیات هر ماژول را مشاهده کنی. قابلیت‌های فعال از موارد نقشه راه جدا هستند.",href:"./index.html#modules",keywords:"ماژول ابزار قابلیت"},
{title:"فضای کار",text:"فضای کار برای مدیریت کارهای شخصی در مرورگر فعلی است. همگام‌سازی ابری و حساب کاربری در نسخه فعلی فعال نیست.",href:"./index.html#workspace",keywords:"فضای کار وظیفه task"},
{title:"پشتیبانی",text:"از مرکز پشتیبانی می‌توانی سؤال، پیشنهاد، انتقاد، شکایت یا گزارش خطا ثبت کنی. کد پیگیری و کلید خصوصی دریافت می‌کنی؛ کلید را محرمانه نگه دار.",href:"./index.html#support",keywords:"کمک پشتیبانی شکایت انتقاد پیشنهاد گزارش خطا"},
{title:"جست‌وجوی سایت",text:"با دکمه جست‌وجو یا میانبر Ctrl+K صفحات، دوره پایتون و ماژول‌ها را پیدا کن.",href:"./index.html#search",keywords:"جستجو search ctrl k"}
];
const MODULE_KNOWLEDGE=[{"id":"ai-hub","title":"AI Hub","description":"مرکز سامان‌دهی ابزارها و سرویس‌های هوش مصنوعی، مدل‌ها و جریان‌های کاری مختلف.","type":"ROADMAP","category":"ai","features":["فهرست و مقایسه مدل‌ها و سرویس‌ها","مدیریت تنظیمات اتصال‌ها از سمت امن سرور","آزمون و ارزیابی خروجی‌ها با معیارهای روشن"]},{"id":"agents","title":"Agents Lab","description":"محیط طراحی و هماهنگی عامل‌های هوشمند با وظایف، ابزارها و محدوده دسترسی مشخص.","type":"ROADMAP","category":"ai","features":["تعریف مأموریت و گردش کار","هماهنگی چند عامل با قرارداد مشخص","ثبت رویدادها، محدودیت اجرا و تأیید انسانی"]},{"id":"developer","title":"Developer Studio","description":"فضایی برای برنامه‌نویسی، مستندسازی، Git، طراحی نرم‌افزار و مدیریت پروژه‌های فنی.","type":"ROADMAP","category":"dev","features":["مدیریت پروژه و مستندات فنی","تحلیل کد و کنترل کیفیت","اتصال امن به مخزن‌ها و ابزارهای توسعه"]},{"id":"secure","title":"Secure Lab","description":"مسیر یادگیری امنیت سایبری با تمرکز بر دفاع، تحلیل، حریم خصوصی و آزمایشگاه‌های مجاز.","type":"ROADMAP","category":"learn","features":["تحلیل لاگ و پایش دفاعی","مبانی امنیت وب و سخت‌سازی سیستم‌ها","تمرین‌های ایمن در محیط‌های آزمایشگاهی مجاز"]},{"id":"network-linux","title":"Network & Linux Lab","description":"مسیر یادگیری شبکه، لینوکس، مدیریت سیستم و عیب‌یابی مرحله‌به‌مرحله.","type":"ROADMAP","category":"learn","features":["مفاهیم شبکه و عیب‌یابی اتصال","خط فرمان و مدیریت لینوکس","تمرین‌های آزمایشگاهی و مستندسازی"]},{"id":"knowledge","title":"Knowledge Library","description":"کتابخانه‌ای ساختاریافته برای یادداشت‌ها، منابع آموزشی و دانش قابل جست‌وجو.","type":"ROADMAP","category":"learn","features":["دسته‌بندی و برچسب‌گذاری منابع","جست‌وجوی دانش و یادداشت‌ها","مسیر یادگیری و مرور دوره‌ای"]},{"id":"creator","title":"Creator Studio","description":"محیط برنامه‌ریزی و تولید محتوای آموزشی و رسانه‌ای در قالب‌های مختلف.","type":"ROADMAP","category":"create","features":["ایده‌پردازی و سناریونویسی","تقویم و گردش انتشار محتوا","مدیریت خروجی‌های تصویری و ویدیویی"]},{"id":"identity","title":"Digital Identity","description":"نمایه دیجیتال و هویت حرفه‌ای یکپارچه با کنترل روشن بر اطلاعات عمومی و خصوصی.","type":"ROADMAP","category":"workspace","features":["نمایه حرفه‌ای و قابل مدیریت","تفکیک اطلاعات عمومی از خصوصی","تنظیمات حریم خصوصی و سطح دسترسی"]},{"id":"workspace","title":"Personal Workspace","description":"فضای شخصی سبک برای مدیریت کارها؛ نسخه فعلی این ماژول در مرورگر فعال است.","type":"LOCAL","category":"workspace","features":["افزودن، تکمیل و حذف کارها","ذخیره محلی در همین مرورگر","خروجی و بازیابی پشتیبان JSON"]}];
for(const module of MODULE_KNOWLEDGE){const status=module.type==="LOCAL"?"در نسخه فعلی فعال است.":"در نقشه راه قرار دارد و هنوز به‌عنوان قابلیت فعال ارائه نشده است.";FAQ.push({title:module.title,text:module.description+" "+status+" قابلیت‌های برنامه‌ریزی‌شده: "+module.features.join("، "),href:"./index.html#modules",keywords:[module.id,module.title,module.category,...module.features].join(" ")});}

const json=(req,env,id,status,data)=>{const h=new Headers({"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'","X-Request-ID":id,"Vary":"Origin"});const origin=req.headers.get("Origin");if(origin&&origins(env).has(origin)){h.set("Access-Control-Allow-Origin",origin);h.set("Access-Control-Allow-Credentials","true");}if(status===405)h.set("Allow","GET, POST, PATCH, OPTIONS");if(status===429)h.set("Retry-After","60");return new Response(JSON.stringify(data),{status,headers:h});};
const fail=(code,message,id)=>({error:{code,message},request_id:id});
function origins(env){return new Set((env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(x=>{try{const u=new URL(x);return u.origin===x&&["https:","http:"].includes(u.protocol);}catch{return false;}}));}
function preflight(req,env,id){const origin=req.headers.get("Origin"),method=req.headers.get("Access-Control-Request-Method"),headers=(req.headers.get("Access-Control-Request-Headers")||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(!origin||!origins(env).has(origin)||!METHODS.has(method)||headers.some(x=>!HEADERS.has(x)||!/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(x)))return json(req,env,id,403,fail("cors_preflight_rejected","CORS preflight rejected.",id));const h=new Headers({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Credentials":"true","Access-Control-Allow-Methods":"GET, POST, PATCH","Access-Control-Allow-Headers":"content-type, authorization, x-request-id, idempotency-key","Access-Control-Max-Age":"600","Vary":"Origin","X-Request-ID":id});return new Response(null,{status:204,headers:h});}
async function body(req,maxBytes=12288){const length=Number(req.headers.get("content-length")||0);if(length>maxBytes)return{ok:false,status:413};if(!req.body)return{ok:false,status:400};const r=req.body.getReader(),chunks=[];let size=0;try{while(true){const x=await r.read();if(x.done)break;size+=x.value.byteLength;if(size>maxBytes){await r.cancel();return{ok:false,status:413};}chunks.push(x.value);}}finally{r.releaseLock();}try{const bytes=new Uint8Array(size);let off=0;for(const x of chunks){bytes.set(x,off);off+=x.byteLength;}const value=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));return value&&typeof value==="object"&&!Array.isArray(value)?{ok:true,value}:{ok:false,status:400};}catch{return{ok:false,status:400};}}
const sha=async s=>{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");};
function token(){const b=new Uint8Array(32);crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");}
async function limit(db,scope,req,max){const ip=req.headers.get("CF-Connecting-IP")||"unknown",bucket=await sha(scope+":"+ip);const row=await db.prepare("INSERT INTO api_rate_limits(bucket,window_started_at,request_count,expires_at) VALUES(?,unixepoch(),1,unixepoch()+3600) ON CONFLICT(bucket) DO UPDATE SET request_count=CASE WHEN excluded.window_started_at>=api_rate_limits.window_started_at+60 THEN 1 ELSE api_rate_limits.request_count+1 END,window_started_at=CASE WHEN excluded.window_started_at>=api_rate_limits.window_started_at+60 THEN excluded.window_started_at ELSE api_rate_limits.window_started_at END,expires_at=unixepoch()+3600 RETURNING request_count").bind(bucket).first();return Boolean(row&&row.request_count<=max);}
const norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u064b-\u065f\u0670\u0640]/g," ").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const STOP_WORDS=new Set(["از","به","با","در","را","که","این","آن","و","یا","برای","یک","من","تو","شما","آیا","چطور","چگونه","چی","چه","است","هست","می","شود","کنم","کنید"]);
const termsOf=value=>norm(value).split(/\s+/).filter(term=>term.length>1&&!STOP_WORDS.has(term));
const countTerm=(terms,term)=>terms.reduce((count,value)=>count+(value===term?1:0),0);
export function knowledge(q){
 const queryTerms=[...new Set(termsOf(q))];
 if(!queryTerms.length)return [];
 const phrase=norm(q);
 return FAQ.map((item,index)=>{
  const titleTerms=termsOf(item.title);
  const bodyTerms=termsOf(item.text);
  const keywordTerms=termsOf(item.keywords);
  const matched=queryTerms.filter(term=>titleTerms.includes(term)||bodyTerms.includes(term)||keywordTerms.includes(term));
  let score=0;
  for(const term of matched){
   score+=Math.min(countTerm(titleTerms,term),2)*3.2;
   score+=Math.min(countTerm(keywordTerms,term),2)*2.2;
   score+=Math.min(countTerm(bodyTerms,term),3);
  }
  const searchable=norm(item.title+" "+item.text+" "+item.keywords);
  const phraseBoost=phrase.length>=5&&searchable.includes(phrase)?3:0;
  const coverage=matched.length/queryTerms.length;
  return {...item,score:score*(0.6+0.4*coverage)+phraseBoost,matchedTerms:matched.length,coverage,index};
 }).filter(item=>item.matchedTerms>0&&item.coverage>=(queryTerms.length===1?1:0.34))
  .sort((a,b)=>b.score-a.score||b.matchedTerms-a.matchedTerms||a.index-b.index)
  .slice(0,3)
  .map(({index,...item})=>item);
}

const CONTENT_TYPES=new Set(["lesson","article","research-note","project-showcase","tool-guide"]);
const CONTENT_STATUSES=new Set(["draft","review","approved","published","archived"]);
const CONTENT_SLUG_PATTERN=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
function decodeContentCursor(value){
 if(typeof value!=="string"||value.length>128)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const publishedAt=value.slice(0,separator),id=value.slice(separator+1);
 if(publishedAt.length>64||!Number.isFinite(Date.parse(publishedAt))||!REQUEST_ID_PATTERN.test(id))return null;
 return {publishedAt,id};
}
function encodeContentCursor(row){return row.published_at+"|"+row.id;}
function parseContentJson(value,fallback=[]){try{const parsed=JSON.parse(value);return Array.isArray(parsed)?parsed:fallback;}catch{return fallback;}}
function contentToWire(row,includeBody=true){
 return {
  id:row.id,slug:row.slug,type:row.content_type,status:row.status,title:row.title,summary:row.summary,
  ...(includeBody?{body:row.body}:{}),
  tags:parseContentJson(row.tags_json),references:parseContentJson(row.references_json),
  version:Number(row.version),created_at:row.created_at,updated_at:row.updated_at,published_at:row.published_at||null
 };
}
function normalizeContentPayload(input,{allowSlug=true}={}){
 if(!input||typeof input!=="object"||Array.isArray(input))return null;
 const allowed=new Set(["slug","type","title","summary","body","tags","references"]);
 if(Object.keys(input).some(key=>!allowed.has(key)))return null;
 const slug=typeof input.slug==="string"?input.slug.trim():"";
 const type=typeof input.type==="string"?input.type:"";
 const title=typeof input.title==="string"?input.title.trim():"";
 const summary=typeof input.summary==="string"?input.summary.trim():"";
 const bodyText=typeof input.body==="string"?input.body.trim():"";
 if((allowSlug&&(!CONTENT_SLUG_PATTERN.test(slug)||slug.length<3||slug.length>80))||
   !CONTENT_TYPES.has(type)||!title||title.length>120||!summary||summary.length>1000||!bodyText||bodyText.length>12000)return null;
 const rawTags=input.tags===undefined?[]:input.tags;
 if(!Array.isArray(rawTags)||rawTags.length>10)return null;
 const tags=[],seen=new Set();
 for(const value of rawTags){
  if(typeof value!=="string")return null;
  const tag=value.trim().replace(/\s+/g," ");
  if(!tag||tag.length>40)return null;
  const key=tag.toLocaleLowerCase("fa");
  if(!seen.has(key)){seen.add(key);tags.push(tag);}
 }
 const rawReferences=input.references===undefined?[]:input.references;
 if(!Array.isArray(rawReferences)||rawReferences.length>5)return null;
 const references=[];
 for(const value of rawReferences){
  if(typeof value!=="string"||value.length>2048)return null;
  try{
   const url=new URL(value.trim());
   if(url.protocol!=="https:"||!url.hostname||url.username||url.password)return null;
   if(!references.includes(url.href))references.push(url.href);
  }catch{return null;}
 }
 return {slug,type,title,summary,body:bodyText,tags,references};
}
async function listPublishedContent(req,env,id,url){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","محتوای منتشرشده فعلاً در دسترس نیست.",id));
 const rawLimit=url.searchParams.get("limit"),limit=rawLimit===null?20:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const type=url.searchParams.get("type"),query=(url.searchParams.get("q")||"").trim(),rawCursor=url.searchParams.get("cursor");
 const cursor=rawCursor===null?null:decodeContentCursor(rawCursor);
 if(!Number.isInteger(limit)||limit<1||limit>50||(type!==null&&!CONTENT_TYPES.has(type))||query.length>100||(rawCursor!==null&&!cursor))
  return json(req,env,id,400,fail("invalid_content_query","پارامترهای جست‌وجوی محتوا نامعتبر هستند.",id));
 const clauses=["status='published'"],parameters=[];
 if(type){clauses.push("content_type=?");parameters.push(type);}
 if(query){clauses.push("(instr(lower(title),lower(?))>0 OR instr(lower(summary),lower(?))>0 OR instr(lower(tags_json),lower(?))>0)");parameters.push(query,query,query);}
 if(cursor){clauses.push("(published_at<? OR (published_at=? AND id<?))");parameters.push(cursor.publishedAt,cursor.publishedAt,cursor.id);}
 const result=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE "+clauses.join(" AND ")+" ORDER BY published_at DESC,id DESC LIMIT ?").bind(...parameters,limit+1).all();
 const rows=Array.isArray(result.results)?result.results:[],hasMore=rows.length>limit,items=rows.slice(0,limit),last=items[items.length-1];
 return json(req,env,id,200,{items:items.map(row=>contentToWire(row,false)),count:items.length,has_more:hasMore,next_cursor:hasMore&&last?encodeContentCursor(last):null,request_id:id});
}
async function readPublishedContent(req,env,id,slug){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","محتوا فعلاً در دسترس نیست.",id));
 const row=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE slug=? AND status='published'").bind(slug).first();
 if(!row)return json(req,env,id,404,fail("content_not_found","محتوای منتشرشده پیدا نشد.",id));
 return json(req,env,id,200,{item:contentToWire(row,true),request_id:id});
}

async function assistant(req,env,id){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","سرویس پشتیبانی موقتاً در دسترس نیست.",id));
 const p=await body(req);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر یا بیش از حد بزرگ است.",id));
 const message=typeof p.value.message==="string"?p.value.message.trim():"";
 if(!message||message.length>1200)return json(req,env,id,400,fail("invalid_message","پیام باید بین ۱ تا ۱۲۰۰ نویسه باشد.",id));
 if(!await limit(env.DB,"assistant",req,20))return json(req,env,id,429,fail("rate_limited","کمی صبر کن و دوباره تلاش کن.",id));
 const found=knowledge(message);
 if(!found.length)return json(req,env,id,200,{answer:"برای این سؤال منبع تأییدشده‌ای در دانش سایت پیدا نکردم و نمی‌خواهم پاسخ حدسی بدهم. می‌توانی گفتگو را به پشتیبانی انسانی ارجاع بدهی.",sources:[],handoff:true,mode:"knowledge_fallback",request_id:id});
 const provider=createAssistantProvider(env);
 if(provider){
  // Browser-supplied assistant messages are forgeable; retain prior user turns only.
  // The current message is added separately below and all history remains untrusted.
  const history=Array.isArray(p.value.history)?p.value.history.filter(x=>x&&x.role==="user"&&typeof x.content==="string"&&x.content.trim()&&x.content!==message).slice(-6).map(x=>({role:"user",content:x.content.slice(0,800)})):[];
  const messages=[
   {role:"system",content:"You are MR_SIAVASH_AI website support. Reply in the user's language. Answer only from verified website context. Never invent site features, status, pricing or policies. If context is insufficient, say so and recommend human support. Never request passwords or payment details. You cannot execute actions."},
   {role:"system",content:"Verified website context: "+JSON.stringify(found.map(x=>({title:x.title,text:x.text,href:x.href})))},
   ...history,
   {role:"user",content:message}
  ];
  try{
   const generated=await provider.generate({messages});
   return json(req,env,id,200,{answer:generated.text,sources:found.map(x=>({title:x.title,href:x.href})),handoff:false,mode:"ai_grounded",request_id:id});
  }catch(error){
   console.error(JSON.stringify({event:"assistant_inference_failed",request_id:id,provider:provider.provider,category:error?.category||"unavailable"}));
  }
 }
 return json(req,env,id,200,{answer:found[0].text,sources:found.map(x=>({title:x.title,href:x.href})),handoff:false,mode:"knowledge_fallback",request_id:id});
}
const MAX_ASSISTANT_STREAM_CHARS=12000;
const SSE_ENCODER=new TextEncoder();
function sseFrame(event,payload){return SSE_ENCODER.encode("event: "+event+"\ndata: "+JSON.stringify(payload)+"\n\n");}
function assistantStreamResponse(req,env,id,source,sources,provider){
 const headers=new Headers({
  "Content-Type":"text/event-stream; charset=utf-8",
  "Cache-Control":"no-store, no-transform",
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"no-referrer",
  "X-Request-ID":id,
  "Vary":"Origin"
 });
 const origin=req.headers.get("Origin");
 if(origin&&origins(env).has(origin)){
  headers.set("Access-Control-Allow-Origin",origin);
  headers.set("Access-Control-Allow-Credentials","true");
 }
 const reader=source.getReader();
 let timeoutHandle=null,closed=false;
 const stream=new ReadableStream({
  start(controller){
   let totalChars=0,buffer="";
   const decoder=new TextDecoder();
   const send=(event,payload)=>{if(!closed)controller.enqueue(sseFrame(event,payload));};
   const finish=(event,payload)=>{
    if(closed)return;
    if(event)send(event,payload);
    send("done",{request_id:id});
    closed=true;
    if(timeoutHandle!==null)clearTimeout(timeoutHandle);
    reader.cancel().catch(()=>{});
    controller.close();
   };
   const parseFrame=frame=>{
    const data=frame.split(/\r?\n/).filter(line=>line.startsWith("data:")).map(line=>line.slice(5).trimStart()).join("\n");
    if(!data)return;
    if(data.trim()==="[DONE]"){finish();return;}
    let value;
    try{value=JSON.parse(data);}catch{return;}
    if(value?.error){finish("error",{code:"assistant_stream_failed",message:"پاسخ دستیار کامل نشد؛ دوباره تلاش کن."});return;}
    const delta=value?.choices?.[0]?.delta?.content??value?.response??value?.result?.response;
    if(typeof delta!=="string"||!delta)return;
    totalChars+=delta.length;
    if(totalChars>MAX_ASSISTANT_STREAM_CHARS){finish("error",{code:"assistant_stream_limit",message:"پاسخ از حد مجاز طولانی‌تر شد."});return;}
    send("token",{content:delta});
   };
   const pump=async()=>{
    try{
     send("meta",{sources,mode:"ai_streaming",request_id:id,model:provider.model});
     while(!closed){
      const part=await reader.read();
      if(part.done){
       buffer+=decoder.decode();
       if(buffer.trim())parseFrame(buffer);
       finish();
       return;
      }
      buffer+=decoder.decode(part.value,{stream:true});
      const frames=buffer.split(/\r?\n\r?\n/);
      buffer=frames.pop()||"";
      if(buffer.length>32768){finish("error",{code:"assistant_stream_frame_limit",message:"قالب پاسخ سرویس معتبر نیست."});return;}
      for(const frame of frames){parseFrame(frame);if(closed)return;}
     }
    }catch(error){
     console.error(JSON.stringify({event:"assistant_stream_failed",request_id:id,provider:provider.provider,category:error?.category||"stream_error"}));
     finish("error",{code:"assistant_stream_failed",message:"پاسخ دستیار کامل نشد؛ دوباره تلاش کن."});
    }
   };
   timeoutHandle=setTimeout(()=>{
    finish("error",{code:"assistant_stream_timeout",message:"زمان مجاز تولید پاسخ به پایان رسید."});
   },provider.requestTimeoutMs);
   pump();
  },
  cancel(reason){
   closed=true;
   if(timeoutHandle!==null)clearTimeout(timeoutHandle);
   return reader.cancel(reason).catch(()=>{});
  }
 });
 return new Response(stream,{status:200,headers});
}
async function assistantStream(req,env,id){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","سرویس پشتیبانی موقتاً در دسترس نیست.",id));
 const p=await body(req);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر یا بیش از حد بزرگ است.",id));
 const message=typeof p.value.message==="string"?p.value.message.trim():"";
 if(!message||message.length>1200)return json(req,env,id,400,fail("invalid_message","پیام باید بین ۱ تا ۱۲۰۰ نویسه باشد.",id));
 if(!await limit(env.DB,"assistant",req,20))return json(req,env,id,429,fail("rate_limited","کمی صبر کن و دوباره تلاش کن.",id));
 const found=knowledge(message);
 const sources=found.map(item=>({title:item.title,href:item.href}));
 if(!found.length)return json(req,env,id,200,{answer:"برای این سؤال منبع تأییدشده‌ای در دانش سایت پیدا نکردم و نمی‌خواهم پاسخ حدسی بدهم. می‌توانی گفتگو را به پشتیبانی انسانی ارجاع بدهی.",sources:[],handoff:true,mode:"knowledge_fallback",request_id:id});
 const provider=createAssistantProvider(env);
 if(provider?.stream){
  const history=Array.isArray(p.value.history)?p.value.history.filter(item=>item&&item.role==="user"&&typeof item.content==="string"&&item.content.trim()&&item.content!==message).slice(-6).map(item=>({role:"user",content:item.content.slice(0,800)})):[];
  const messages=[
   {role:"system",content:"You are MR_SIAVASH_AI website support. Reply in the user's language. Answer only from verified website context. Never invent site features, status, pricing or policies. If context is insufficient, say so and recommend human support. Never request passwords or payment details. You cannot execute actions."},
   {role:"system",content:"Verified website context: "+JSON.stringify(found.map(item=>({title:item.title,text:item.text,href:item.href})))},
   ...history,
   {role:"user",content:message}
  ];
  try{
   const stream=await provider.stream({messages});
   return assistantStreamResponse(req,env,id,stream,sources,provider);
  }catch(error){
   console.error(JSON.stringify({event:"assistant_stream_start_failed",request_id:id,provider:provider.provider,category:error?.category||"unavailable"}));
  }
 }
 return json(req,env,id,200,{answer:found[0].text,sources,handoff:false,mode:"knowledge_fallback",request_id:id});
}

function fromB64(s){const v=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(v+"=".repeat((4-v.length%4)%4)),c=>c.charCodeAt(0));}
function jwtPart(s){return JSON.parse(new TextDecoder().decode(fromB64(s)));}
async function adminIdentity(req,env){if(!env.CF_ACCESS_TEAM_DOMAIN||!env.CF_ACCESS_AUD||!env.ADMIN_EMAILS)return null;let issuer;try{const u=new URL(env.CF_ACCESS_TEAM_DOMAIN.startsWith("https://")?env.CF_ACCESS_TEAM_DOMAIN:"https://"+env.CF_ACCESS_TEAM_DOMAIN);if(u.protocol!=="https:"||u.pathname!=="/")return null;issuer=u.origin;}catch{return null;}const jwt=req.headers.get("Cf-Access-Jwt-Assertion");if(!jwt||jwt.length>8192)return null;const parts=jwt.split(".");if(parts.length!==3)return null;try{const h=jwtPart(parts[0]),c=jwtPart(parts[1]),now=Math.floor(Date.now()/1000);if(h.alg!=="RS256"||!h.kid||c.iss!==issuer||!Array.isArray(c.aud)||!c.aud.includes(env.CF_ACCESS_AUD)||!Number.isFinite(c.exp)||c.exp<=now||(Number.isFinite(c.nbf)&&c.nbf>now)||typeof c.email!=="string")return null;if(!env.ADMIN_EMAILS.split(",").map(x=>x.trim().toLowerCase()).includes(c.email.toLowerCase()))return null;const r=await fetch(issuer+"/cdn-cgi/access/certs");if(!r.ok)return null;const keys=await r.json(),jwk=keys.keys?.find(x=>x.kid===h.kid&&x.kty==="RSA"&&x.alg==="RS256");if(!jwk)return null;const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);const valid=await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,fromB64(parts[2]),new TextEncoder().encode(parts[0]+"."+parts[1]));return valid?{email:c.email.toLowerCase()}:null;}catch{return null;}}
const bearer=req=>{const m=/^Bearer ([a-f0-9]{64})$/i.exec(req.headers.get("Authorization")||"");return m?.[1]||null;};
async function createTicket(req,env,id,value){if(!env.DB)return json(req,env,id,503,fail("database_unavailable","ذخیره‌سازی پشتیبانی در دسترس نیست.",id));const subject=typeof value.subject==="string"?value.subject.trim().slice(0,120):"",message=typeof value.message==="string"?value.message.trim().slice(0,4000):"",email=typeof value.contact_email==="string"?value.contact_email.trim().slice(0,254):"",category=CATEGORIES.has(value.category)?value.category:"other";const transcript=Array.isArray(value.messages)?value.messages.slice(-10).filter(x=>x&&(x.role==="user"||x.role==="assistant")&&typeof x.content==="string"&&x.content.trim()&&x.content.length<=4000):[];if(!subject||(!message&&!transcript.some(x=>x.role==="user"))||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return json(req,env,id,400,fail("invalid_ticket","موضوع و پیام لازم است؛ ایمیل اختیاری باید معتبر باشد.",id));if(value.website)return json(req,env,id,202,{accepted:true,request_id:id});if(value.consent!==true)return json(req,env,id,400,fail("consent_required","برای ثبت درخواست، تأیید اطلاعیهٔ حریم خصوصی لازم است.",id));const retentionDays=configuredSupportRetention(env);if(retentionDays===null)return json(req,env,id,503,fail("support_retention_required","ثبت آنلاین درخواست تا فعال شدن سیاست نگهداری در دسترس نیست.",id));if(!await limit(env.DB,"ticket-create",req,5))return json(req,env,id,429,fail("rate_limited","برای ثبت درخواست جدید کمی صبر کن.",id));const ticketId=crypto.randomUUID(),secret=token(),code="MS-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,"0")).join("").toUpperCase(),now=new Date().toISOString();const messages=transcript.length?transcript:[{role:"user",content:message}];if(message&&!messages.some(x=>x.role==="user"&&x.content===message))messages.push({role:"user",content:message});const stmts=[env.DB.prepare("INSERT INTO support_tickets(id,ticket_code,access_token_hash,category,subject,contact_email,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'open',?,?)").bind(ticketId,code,await sha(secret),category,subject,email||null,now,now),...messages.map(x=>env.DB.prepare("INSERT INTO support_messages(id,ticket_id,sender_role,body,created_at) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),ticketId,x.role==="assistant"?"assistant":"user",x.content.trim(),now))];await env.DB.batch(stmts);return json(req,env,id,201,{ticket:{id:ticketId,code,token:secret,status:"open",retention_days:retentionDays},notice:"کلید خصوصی فقط یک‌بار نمایش داده می‌شود؛ درخواست پس از "+retentionDays+" روز بدون به‌روزرسانی حذف می‌شود.",request_id:id});}
async function publicTicket(req,env,id,ticketCode,reply){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","ذخیره‌سازی در دسترس نیست.",id));
 const secret=bearer(req);
 if(!secret)return json(req,env,id,404,fail("ticket_not_found","درخواست پیدا نشد یا کلید خصوصی معتبر نیست.",id));
 const ticket=await env.DB.prepare("SELECT id,ticket_code,category,subject,status,created_at,updated_at FROM support_tickets WHERE ticket_code=? AND access_token_hash=?").bind(ticketCode,await sha(secret)).first();
 if(!ticket)return json(req,env,id,404,fail("ticket_not_found","درخواست پیدا نشد یا کلید خصوصی معتبر نیست.",id));
 if(!reply&&req.method==="GET"){
  const page=await readTicketMessages(env,ticket.id,new URL(req.url));
  if(!page)return json(req,env,id,400,fail("invalid_message_query","پارامترهای تاریخچه پیام نامعتبر هستند.",id));
  const statusHistory=await readTicketStatusHistory(env,ticket.id,new URL(req.url));
   if(!statusHistory)return json(req,env,id,400,fail("invalid_status_history_query","پارامترهای تاریخچه وضعیت نامعتبر هستند.",id));
   return json(req,env,id,200,{ticket,...page,...statusHistory,request_id:id});
 }
 if(reply&&req.method==="POST"){
  const p=await body(req);
  if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر است.",id));
  const message=typeof p.value.message==="string"?p.value.message.trim():"";
  if(!message||message.length>4000)return json(req,env,id,400,fail("invalid_message","پیام باید بین ۱ تا ۴۰۰۰ نویسه باشد.",id));
  const idempotencyKey=(req.headers.get("Idempotency-Key")||"").toLowerCase();
  if(!REQUEST_ID_PATTERN.test(idempotencyKey))return json(req,env,id,400,fail("invalid_idempotency_key","کلید یکتای درخواست معتبر نیست.",id));
  const now=new Date(),nowIso=now.toISOString();
  const expiresAt=new Date(now.getTime()+86400000).toISOString();
  const fingerprint=await sha(secret+"\n"+message);
  const readReplay=()=>env.DB.prepare("SELECT request_fingerprint FROM support_message_idempotency WHERE ticket_id=? AND idempotency_key=? AND expires_at>?").bind(ticket.id,idempotencyKey,nowIso).first();
  const replayResponse=record=>record.request_fingerprint===fingerprint
    ?json(req,env,id,200,{accepted:true,duplicate:true,request_id:id})
    :json(req,env,id,409,fail("idempotency_conflict","این کلید قبلاً برای پیام دیگری استفاده شده است.",id));
  let existing;
  try{existing=await readReplay();}catch{return json(req,env,id,503,fail("database_unavailable","ذخیره‌سازی در دسترس نیست؛ کمی بعد دوباره تلاش کن.",id));}
  if(existing)return replayResponse(existing);
  if(!await limit(env.DB,"ticket-reply",req,10))return json(req,env,id,429,fail("rate_limited","کمی صبر کن و دوباره تلاش کن.",id));
  try{
   await env.DB.batch([
    env.DB.prepare("DELETE FROM support_message_idempotency WHERE ticket_id=? AND idempotency_key=? AND expires_at<=?").bind(ticket.id,idempotencyKey,nowIso),
    env.DB.prepare("INSERT INTO support_message_idempotency(ticket_id,idempotency_key,request_fingerprint,created_at,expires_at) VALUES(?,?,?,?,?)").bind(ticket.id,idempotencyKey,fingerprint,nowIso,expiresAt),
    env.DB.prepare("INSERT INTO support_messages(id,ticket_id,sender_role,body,created_at) VALUES(?,?, 'user',?,?)").bind(crypto.randomUUID(),ticket.id,message,nowIso),
    env.DB.prepare("UPDATE support_tickets SET status='open',updated_at=? WHERE id=?").bind(nowIso,ticket.id)
   ]);
  }catch{
   let raced;
   try{raced=await readReplay();}catch{return json(req,env,id,503,fail("database_unavailable","ذخیره‌سازی در دسترس نیست؛ کمی بعد دوباره تلاش کن.",id));}
   if(raced)return replayResponse(raced);
   return json(req,env,id,503,fail("database_unavailable","ذخیره‌سازی در دسترس نیست؛ کمی بعد دوباره تلاش کن.",id));
  }
  return json(req,env,id,201,{accepted:true,request_id:id});
 }
 return json(req,env,id,405,fail("method_not_allowed","روش درخواست مجاز نیست.",id));
}
const ADMIN_TICKET_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function decodeAdminTicketCursor(value) {
 if (typeof value !== "string" || value.length > 128) return null;
 const separator = value.lastIndexOf("|");
 if (separator < 1) return null;
 const updatedAt = value.slice(0, separator);
 const id = value.slice(separator + 1);
 if (updatedAt.length > 64 || !Number.isFinite(Date.parse(updatedAt)) || !ADMIN_TICKET_ID_PATTERN.test(id)) return null;
 return { updatedAt, id };
}
function encodeAdminTicketCursor(ticket) {
 return ticket.updated_at + "|" + ticket.id;
}
function decodeAdminRetentionCursor(value) {
 return decodeAdminTicketCursor(value);
}
function encodeAdminRetentionCursor(run) {
 return run.completed_at + "|" + run.id;
}

function decodeMessageCursor(value) {
 if(typeof value!== "string"||value.length>128)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const createdAt=value.slice(0,separator),id=value.slice(separator+1);
 if(createdAt.length>64||!Number.isFinite(Date.parse(createdAt))||!ADMIN_TICKET_ID_PATTERN.test(id))return null;
 return {createdAt,id};
}
function encodeMessageCursor(message){return message.created_at+"|"+message.id;}
async function readTicketMessages(env,ticketId,url){
 const rawLimit=url.searchParams.get("limit"),limit=rawLimit===null?50:/^\d{1,3}$/.test(rawLimit)?Number(rawLimit):NaN;
 const rawCursor=url.searchParams.get("cursor"),cursor=rawCursor===null?null:decodeMessageCursor(rawCursor);
 if(!Number.isInteger(limit)||limit<1||limit>100||(rawCursor!==null&&!cursor))return null;
 const parameters=[ticketId],where=cursor?" AND (created_at<? OR (created_at=? AND id<?))":"";
 if(cursor)parameters.push(cursor.createdAt,cursor.createdAt,cursor.id);
 parameters.push(limit+1);
 const query=await env.DB.prepare("SELECT id,sender_role,body,created_at FROM support_messages WHERE ticket_id=?"+where+" ORDER BY created_at DESC,id DESC LIMIT ?").bind(...parameters).all();
 const rows=Array.isArray(query.results)?query.results:[],hasMore=rows.length>limit,page=rows.slice(0,limit),oldest=page[page.length-1];
 return {messages:page.slice().reverse().map(({id:_id,...message})=>message),has_more:hasMore,next_cursor:hasMore&&oldest?encodeMessageCursor(oldest):null};
}

function decodeStatusHistoryCursor(value){
 if(typeof value!=="string"||value.length>96)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const createdAt=value.slice(0,separator),rawId=value.slice(separator+1),id=Number(rawId);
 if(createdAt.length>64||!Number.isFinite(Date.parse(createdAt))||!/^\d{1,16}$/.test(rawId)||!Number.isSafeInteger(id)||id<1)return null;
 return {createdAt,id:Number(rawId)};
}
function encodeStatusHistoryCursor(event){return event.created_at+"|"+event.id;}
async function readTicketStatusHistory(env,ticketId,url){
 const rawLimit=url.searchParams.get("status_limit"),limit=rawLimit===null?50:/^\d{1,3}$/.test(rawLimit)?Number(rawLimit):NaN;
 const rawCursor=url.searchParams.get("status_cursor"),cursor=rawCursor===null?null:decodeStatusHistoryCursor(rawCursor);
 if(!Number.isInteger(limit)||limit<1||limit>100||(rawCursor!==null&&!cursor))return null;
 const parameters=[ticketId],where=cursor?" AND (created_at<? OR (created_at=? AND id<?))":"";
 if(cursor)parameters.push(cursor.createdAt,cursor.createdAt,cursor.id);
 parameters.push(limit+1);
 const query=await env.DB.prepare("SELECT id,from_status,to_status,created_at FROM support_ticket_status_events WHERE ticket_id=?"+where+" ORDER BY created_at DESC,id DESC LIMIT ?").bind(...parameters).all();
 const rows=Array.isArray(query.results)?query.results:[],hasMore=rows.length>limit,page=rows.slice(0,limit),oldest=page[page.length-1];
 return {
  status_history:page.slice().reverse().map(({id:_id,from_status,to_status,created_at})=>({from_status,to_status,created_at})),
  status_history_has_more:hasMore,
  status_history_next_cursor:hasMore&&oldest?encodeStatusHistoryCursor(oldest):null
 };
}
function decodeAdminAuditCursor(value){
 if(typeof value!=="string"||value.length>128)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const createdAt=value.slice(0,separator),rawId=value.slice(separator+1),id=Number(rawId);
 if(createdAt.length>64||!Number.isFinite(Date.parse(createdAt))||!/^\d{1,16}$/.test(rawId)||!Number.isSafeInteger(id)||id<1)return null;
 return {createdAt,id};
}
function encodeAdminAuditCursor(event){return event.created_at+"|"+event.id;}

async function admin(req,env,id,path){const identity=await adminIdentity(req,env);if(!identity)return json(req,env,id,401,fail("admin_auth_required","دسترسی مدیریتی تأیید نشد.",id));if(!env.DB)return json(req,env,id,503,fail("database_unavailable","پایگاه داده در دسترس نیست.",id));

if(path==="/v1/admin/content"&&req.method==="GET"){
 const url=new URL(req.url),rawLimit=url.searchParams.get("limit"),rawStatus=url.searchParams.get("status"),rawType=url.searchParams.get("type"),query=(url.searchParams.get("q")||"").trim();
 const limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 if(!Number.isInteger(limit)||limit<1||limit>50||(rawStatus!==null&&!CONTENT_STATUSES.has(rawStatus))||(rawType!==null&&!CONTENT_TYPES.has(rawType))||query.length>100)
  return json(req,env,id,400,fail("invalid_content_query","فیلترهای مدیریت محتوا نامعتبر هستند.",id));
 const clauses=[],parameters=[];
 if(rawStatus){clauses.push("status=?");parameters.push(rawStatus);}
 if(rawType){clauses.push("content_type=?");parameters.push(rawType);}
 if(query){clauses.push("(instr(lower(title),lower(?))>0 OR instr(lower(summary),lower(?))>0 OR instr(lower(slug),lower(?))>0)");parameters.push(query,query,query);}
 const result=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries"+(clauses.length?" WHERE "+clauses.join(" AND "):"")+" ORDER BY updated_at DESC,id DESC LIMIT ?").bind(...parameters,limit).all();
 const items=Array.isArray(result.results)?result.results:[];
 return json(req,env,id,200,{items:items.map(row=>contentToWire(row,true)),count:items.length,admin:identity.email,request_id:id});
}
if(path==="/v1/admin/content"&&req.method==="POST"){
 if(!await limit(env.DB,"admin-content-write",req,30))return json(req,env,id,429,fail("rate_limited","تعداد تغییرات محتوا بیش از حد مجاز است.",id));
 const p=await body(req,65536);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه محتوا نامعتبر یا بیش از حد بزرگ است.",id));
 const input=normalizeContentPayload(p.value);
 if(!input)return json(req,env,id,400,fail("invalid_content","نوع، نامک، عنوان، چکیده، متن، برچسب‌ها یا منابع معتبر نیستند.",id));
 const exists=await env.DB.prepare("SELECT id FROM content_entries WHERE slug=?").bind(input.slug).first();
 if(exists)return json(req,env,id,409,fail("content_slug_conflict","این نامک قبلاً استفاده شده است.",id));
 const contentId=crypto.randomUUID(),now=new Date().toISOString(),tags=JSON.stringify(input.tags),references=JSON.stringify(input.references);
 await env.DB.batch([
  env.DB.prepare("INSERT INTO content_entries(id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_by,updated_by,created_at,updated_at,published_at) VALUES(?,?,?,'draft',?,?,?,?,?,1,?,?,?, ?,NULL)").bind(contentId,input.slug,input.type,input.title,input.summary,input.body,tags,references,identity.email,identity.email,now,now),
  env.DB.prepare("INSERT INTO content_revisions(content_id,revision,content_type,status,title,summary,body,tags_json,references_json,editor_email,action,created_at) VALUES(?,1,?,'draft',?,?,?,?,?,?, 'created',?)").bind(contentId,input.type,input.title,input.summary,input.body,tags,references,identity.email,now),
  env.DB.prepare("INSERT INTO admin_content_audit_events(event_id,actor_email,action,content_id,request_id,summary,created_at) VALUES(?,?, 'content.created',?,?,?,?)").bind(crypto.randomUUID(),identity.email,contentId,id,"پیش‌نویس محتوا ایجاد شد.",now)
 ]);
 const created=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE id=?").bind(contentId).first();
 return json(req,env,id,201,{item:created?contentToWire(created,true):null,request_id:id});
}
const contentStatus=/^\/v1\/admin\/content\/([0-9a-f-]{36})\/status$/.exec(path);
const contentRevisions=/^\/v1\/admin\/content\/([0-9a-f-]{36})\/revisions$/.exec(path);
const contentItem=/^\/v1\/admin\/content\/([0-9a-f-]{36})$/.exec(path);
if(contentRevisions&&req.method==="GET"){
 const rawLimit=new URL(req.url).searchParams.get("limit"),limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 if(!Number.isInteger(limit)||limit<1||limit>50)return json(req,env,id,400,fail("invalid_revision_query","محدوده تاریخچه نامعتبر است.",id));
 const query=await env.DB.prepare("SELECT revision,content_type,status,title,summary,body,tags_json,references_json,editor_email,action,created_at FROM content_revisions WHERE content_id=? ORDER BY revision DESC LIMIT ?").bind(contentRevisions[1],limit).all();
 return json(req,env,id,200,{items:(query.results||[]).map(row=>({
  revision:Number(row.revision),type:row.content_type,status:row.status,title:row.title,summary:row.summary,
  body:row.body,tags:parseContentJson(row.tags_json),references:parseContentJson(row.references_json),
  editor_email:row.editor_email,action:row.action,created_at:row.created_at
 })),request_id:id});
}
if(contentItem&&req.method==="PATCH"){
 if(!await limit(env.DB,"admin-content-write",req,30))return json(req,env,id,429,fail("rate_limited","تعداد تغییرات محتوا بیش از حد مجاز است.",id));
 const p=await body(req,65536);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه محتوا نامعتبر یا بیش از حد بزرگ است.",id));
 if(!p.value||typeof p.value!=="object"||Array.isArray(p.value))return json(req,env,id,400,fail("invalid_content_update","بدنه ویرایش محتوا باید یک شیء JSON باشد.",id));
 const current=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE id=?").bind(contentItem[1]).first();
 if(!current)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
 if(["published","archived"].includes(current.status))return json(req,env,id,409,fail("content_locked","برای ویرایش محتوای منتشرشده یا بایگانی‌شده، ابتدا آن را به پیش‌نویس برگردان.",id));
 const updateKeys=new Set(["version","type","title","summary","body","tags","references"]);
 if(Object.keys(p.value).some(key=>!updateKeys.has(key))||!Number.isSafeInteger(p.value.version)||p.value.version<1||
   !Object.keys(p.value).some(key=>key!=="version"))
  return json(req,env,id,400,fail("invalid_content_update","فقط فیلدهای ویرایش‌شدنی و شماره نسخه پذیرفته می‌شوند.",id));
 if(p.value.version!==Number(current.version))return json(req,env,id,409,fail("content_version_conflict","محتوا تغییر کرده است؛ نسخه تازه را دریافت و دوباره ویرایش کن.",id));
 const merged={
  slug:current.slug,type:p.value.type??current.content_type,title:p.value.title??current.title,
  summary:p.value.summary??current.summary,body:p.value.body??current.body,
  tags:p.value.tags??parseContentJson(current.tags_json),references:p.value.references??parseContentJson(current.references_json)
 };
 const input=normalizeContentPayload(merged,{allowSlug:true});
 if(!input)return json(req,env,id,400,fail("invalid_content","فیلدهای محتوا معتبر نیستند.",id));
 const nextVersion=Number(current.version)+1,now=new Date().toISOString(),tags=JSON.stringify(input.tags),references=JSON.stringify(input.references);
 await env.DB.batch([
  env.DB.prepare("UPDATE content_entries SET content_type=?,title=?,summary=?,body=?,tags_json=?,references_json=?,version=?,updated_by=?,updated_at=? WHERE id=? AND version=? AND status IN ('draft','review','approved')").bind(input.type,input.title,input.summary,input.body,tags,references,nextVersion,identity.email,now,current.id,current.version),
  env.DB.prepare("INSERT INTO content_revisions(content_id,revision,content_type,status,title,summary,body,tags_json,references_json,editor_email,action,created_at) SELECT id,version,content_type,status,title,summary,body,tags_json,references_json,?,'updated',updated_at FROM content_entries WHERE id=? AND version=?").bind(identity.email,current.id,nextVersion),
  env.DB.prepare("INSERT INTO admin_content_audit_events(event_id,actor_email,action,content_id,request_id,summary,created_at) SELECT ?,?,'content.updated',id,?,?,? FROM content_entries WHERE id=? AND version=?").bind(crypto.randomUUID(),identity.email,id,"نسخه محتوای مدیریتی ویرایش شد.",now,current.id,nextVersion)
 ]);
 const updated=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE id=?").bind(current.id).first();
 if(!updated||Number(updated.version)!==nextVersion)return json(req,env,id,409,fail("content_version_conflict","محتوا هم‌زمان تغییر کرده است؛ دوباره بارگذاری کن.",id));
 return json(req,env,id,200,{item:contentToWire(updated,true),request_id:id});
}
if(contentStatus&&req.method==="POST"){
 if(!await limit(env.DB,"admin-content-write",req,30))return json(req,env,id,429,fail("rate_limited","تعداد تغییرات محتوا بیش از حد مجاز است.",id));
 const p=await body(req);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","درخواست تغییر وضعیت نامعتبر است.",id));
 if(!p.value||typeof p.value!=="object"||Array.isArray(p.value))return json(req,env,id,400,fail("invalid_status","بدنه تغییر وضعیت باید یک شیء JSON باشد.",id));
 if(Object.keys(p.value).some(key=>!["status","version"].includes(key))||Object.keys(p.value).length!==2)
  return json(req,env,id,400,fail("invalid_status","فقط وضعیت و نسخه مورد انتظار پذیرفته می‌شوند.",id));
 const target=p.value.status,version=p.value.version;
 if(!CONTENT_STATUSES.has(target)||!Number.isSafeInteger(version)||version<1)return json(req,env,id,400,fail("invalid_status","وضعیت یا نسخه محتوا معتبر نیست.",id));
 const current=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE id=?").bind(contentStatus[1]).first();
 if(!current)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
 if(Number(current.version)!==version)return json(req,env,id,409,fail("content_version_conflict","نسخه محتوا منقضی شده است.",id));
 const transitions={draft:["review"],review:["draft","approved"],approved:["review","published"],published:["archived"],archived:["draft"]};
 if(!transitions[current.status]?.includes(target))return json(req,env,id,409,fail("invalid_content_transition","این گذار وضعیت محتوا مجاز نیست.",id));
 const nextVersion=version+1,now=new Date().toISOString();
 await env.DB.batch([
  env.DB.prepare("UPDATE content_entries SET status=?,version=?,updated_by=?,updated_at=?,published_at=CASE WHEN ?='published' THEN ? WHEN ?='draft' THEN NULL ELSE published_at END WHERE id=? AND version=? AND status=?").bind(target,nextVersion,identity.email,now,target,now,target,current.id,version,current.status),
  env.DB.prepare("INSERT INTO content_revisions(content_id,revision,content_type,status,title,summary,body,tags_json,references_json,editor_email,action,created_at) SELECT id,version,content_type,status,title,summary,body,tags_json,references_json,?,'status_changed',updated_at FROM content_entries WHERE id=? AND version=?").bind(identity.email,current.id,nextVersion),
  env.DB.prepare("INSERT INTO admin_content_audit_events(event_id,actor_email,action,content_id,request_id,summary,created_at) SELECT ?,?,'content.status_changed',id,?,?,? FROM content_entries WHERE id=? AND version=?").bind(crypto.randomUUID(),identity.email,id,"وضعیت محتوا از "+current.status+" به "+target+" تغییر کرد.",now,current.id,nextVersion)
 ]);
 const updated=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,tags_json,references_json,version,created_at,updated_at,published_at FROM content_entries WHERE id=?").bind(current.id).first();
 if(!updated||Number(updated.version)!==nextVersion)return json(req,env,id,409,fail("content_version_conflict","محتوا هم‌زمان تغییر کرده است؛ دوباره بارگذاری کن.",id));
 return json(req,env,id,200,{item:contentToWire(updated,true),request_id:id});
}
if(path==="/v1/admin/content-audit-events"&&req.method==="GET"){
 const rawLimit=new URL(req.url).searchParams.get("limit"),limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 if(!Number.isInteger(limit)||limit<1||limit>50)return json(req,env,id,400,fail("invalid_audit_query","محدوده گزارش محتوا نامعتبر است.",id));
 const query=await env.DB.prepare("SELECT event_id,actor_email,action,content_id,request_id,summary,created_at FROM admin_content_audit_events ORDER BY created_at DESC,id DESC LIMIT ?").bind(limit).all();
 return json(req,env,id,200,{events:query.results||[],request_id:id});
}
if(path==="/v1/admin/dashboard"&&req.method==="GET"){
 const nowSeconds=Math.floor(Date.now()/1000);
 const [ticketCounts,messageCounts,activeLimits,lastRetention,auditCounts]=await Promise.all([
  env.DB.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(CASE WHEN status='open' THEN 1 ELSE 0 END),0) AS open,COALESCE(SUM(CASE WHEN status='in_progress' THEN 1 ELSE 0 END),0) AS in_progress,COALESCE(SUM(CASE WHEN status='waiting_user' THEN 1 ELSE 0 END),0) AS waiting_user,COALESCE(SUM(CASE WHEN status='resolved' THEN 1 ELSE 0 END),0) AS resolved FROM support_tickets").first(),
  env.DB.prepare("SELECT COUNT(*) AS total FROM support_messages").first(),
  env.DB.prepare("SELECT COUNT(*) AS active FROM api_rate_limits WHERE expires_at>?").bind(nowSeconds).first(),
  env.DB.prepare("SELECT completed_at FROM support_retention_runs ORDER BY completed_at DESC LIMIT 1").first(),
  env.DB.prepare("SELECT COUNT(*) AS total FROM admin_audit_events").first()
 ]);
 return json(req,env,id,200,{
  tickets:{
   total:Number(ticketCounts?.total||0),
   open:Number(ticketCounts?.open||0),
   in_progress:Number(ticketCounts?.in_progress||0),
   waiting_user:Number(ticketCounts?.waiting_user||0),
   resolved:Number(ticketCounts?.resolved||0)
  },
  messages:{total:Number(messageCounts?.total||0)},
  rateLimits:{active:Number(activeLimits?.active||0)},
  audit:{total:Number(auditCounts?.total||0)},
  retention:{
   days:configuredSupportRetention(env),
   lastCompletedAt:typeof lastRetention?.completed_at==="string"?lastRetention.completed_at:null
  },
  request_id:id
 });
}
if(path==="/v1/admin/audit-events"&&req.method==="GET"){
 const url=new URL(req.url),rawLimit=url.searchParams.get("limit"),rawCursor=url.searchParams.get("cursor");
 const limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const cursor=rawCursor===null?null:decodeAdminAuditCursor(rawCursor);
 if(!Number.isInteger(limit)||limit<1||limit>50||(rawCursor!==null&&!cursor))
  return json(req,env,id,400,fail("invalid_audit_query","پارامترهای سابقه مدیریتی نامعتبر هستند.",id));
 const parameters=cursor?[cursor.createdAt,cursor.createdAt,cursor.id,limit+1]:[limit+1];
 const statement="SELECT id,event_id,actor_email,action,target_type,target_id,outcome,summary,created_at FROM admin_audit_events"+
  (cursor?" WHERE created_at<? OR (created_at=? AND id<?)":"")+
  " ORDER BY created_at DESC,id DESC LIMIT ?";
 const query=await env.DB.prepare(statement).bind(...parameters).all();
 const rows=Array.isArray(query.results)?query.results:[],hasMore=rows.length>limit,events=rows.slice(0,limit),last=events[events.length-1];
 return json(req,env,id,200,{events,count:events.length,has_more:hasMore,next_cursor:hasMore&&last?encodeAdminAuditCursor(last):null,request_id:id});
}if(path==="/v1/admin/support/retention-runs"&&req.method==="GET"){
 const url=new URL(req.url),rawLimit=url.searchParams.get("limit"),rawCursor=url.searchParams.get("cursor");
 const limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const cursor=rawCursor===null?null:decodeAdminRetentionCursor(rawCursor);
 if(!Number.isInteger(limit)||limit<1||limit>50||(rawCursor!==null&&!cursor))
  return json(req,env,id,400,fail("invalid_retention_query","پارامترهای سابقهٔ پاک‌سازی نامعتبر هستند.",id));
 const parameters=cursor?[cursor.updatedAt,cursor.updatedAt,cursor.id,limit+1]:[limit+1];
 const statement="SELECT id,scheduled_time,completed_at,retention_days,deleted_support_tickets,deleted_idempotency_records,deleted_rate_limit_buckets FROM support_retention_runs"+
  (cursor?" WHERE completed_at<? OR (completed_at=? AND id<?)":"")+" ORDER BY completed_at DESC,id DESC LIMIT ?";
 const query=await env.DB.prepare(statement).bind(...parameters).all();
 const rows=Array.isArray(query.results)?query.results:[],hasMore=rows.length>limit,page=rows.slice(0,limit),last=page[page.length-1];
 const runs=page.map(({id:_id,...run})=>run);
 return json(req,env,id,200,{runs,count:runs.length,has_more:hasMore,next_cursor:hasMore&&last?encodeAdminRetentionCursor(last):null,admin:identity.email,request_id:id});
}if(path==="/v1/admin/support/tickets"&&req.method==="GET"){
 const url=new URL(req.url),status=url.searchParams.get("status"),rawLimit=url.searchParams.get("limit"),search=(url.searchParams.get("q")||"").trim(),rawCursor=url.searchParams.get("cursor");
 const limit=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const cursor=rawCursor===null?null:decodeAdminTicketCursor(rawCursor);
 if((status!==null&&!STATUSES.has(status))||!Number.isInteger(limit)||limit<1||limit>50||search.length>100||(rawCursor!==null&&!cursor))
  return json(req,env,id,400,fail("invalid_ticket_query","پارامترهای فهرست درخواست‌ها نامعتبر هستند.",id));
 const clauses=[],parameters=[];
 if(status!==null){clauses.push("status=?");parameters.push(status);}
 if(search){clauses.push("(instr(lower(ticket_code),lower(?))>0 OR instr(lower(subject),lower(?))>0 OR instr(lower(COALESCE(contact_email,'')),lower(?))>0 OR EXISTS (SELECT 1 FROM support_messages AS m WHERE m.ticket_id=support_tickets.id AND instr(lower(m.body),lower(?))>0))");parameters.push(search,search,search,search);}
 if(cursor){clauses.push("(updated_at<? OR (updated_at=? AND id<?))");parameters.push(cursor.updatedAt,cursor.updatedAt,cursor.id);}
 const statement="SELECT id,ticket_code,category,subject,contact_email,status,created_at,updated_at FROM support_tickets"+
  (clauses.length?" WHERE "+clauses.join(" AND "):"")+" ORDER BY updated_at DESC,id DESC LIMIT ?";
 const query=await env.DB.prepare(statement).bind(...parameters,limit+1).all();
 const rows=Array.isArray(query.results)?query.results:[],hasMore=rows.length>limit,tickets=rows.slice(0,limit),last=tickets[tickets.length-1];
 return json(req,env,id,200,{tickets,count:tickets.length,has_more:hasMore,next_cursor:hasMore&&last?encodeAdminTicketCursor(last):null,admin:identity.email,request_id:id});
}const detail=/^\/v1\/admin\/support\/tickets\/([0-9a-f-]{36})$/.exec(path),reply=/^\/v1\/admin\/support\/tickets\/([0-9a-f-]{36})\/messages$/.exec(path),change=/^\/v1\/admin\/support\/tickets\/([0-9a-f-]{36})\/status$/.exec(path);if(detail&&req.method==="GET"){
  const ticket=await env.DB.prepare("SELECT id,ticket_code,category,subject,contact_email,status,created_at,updated_at FROM support_tickets WHERE id=?").bind(detail[1]).first();
  if(!ticket)return json(req,env,id,404,fail("ticket_not_found","درخواست پیدا نشد.",id));
  const page=await readTicketMessages(env,detail[1],new URL(req.url));
  if(!page)return json(req,env,id,400,fail("invalid_message_query","پارامترهای تاریخچه پیام نامعتبر هستند.",id));
  const statusHistory=await readTicketStatusHistory(env,detail[1],new URL(req.url));
   if(!statusHistory)return json(req,env,id,400,fail("invalid_status_history_query","پارامترهای تاریخچه وضعیت نامعتبر هستند.",id));
   return json(req,env,id,200,{ticket,...page,...statusHistory,request_id:id});
}if(reply&&req.method==="POST"){
 const exists=await env.DB.prepare("SELECT id FROM support_tickets WHERE id=?").bind(reply[1]).first();
 if(!exists)return json(req,env,id,404,fail("ticket_not_found","درخواست پیدا نشد.",id));
 const p=await body(req);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر است.",id));
 const message=typeof p.value.message==="string"?p.value.message.trim():"";
 if(!message||message.length>4000)return json(req,env,id,400,fail("invalid_message","متن پاسخ نامعتبر است.",id));
 const now=new Date().toISOString();
 await env.DB.batch([
  env.DB.prepare("INSERT INTO support_messages(id,ticket_id,sender_role,body,created_at) VALUES(?,?, 'admin',?,?)").bind(crypto.randomUUID(),reply[1],message,now),
  env.DB.prepare("UPDATE support_tickets SET status='waiting_user',updated_at=? WHERE id=?").bind(now,reply[1]),
  env.DB.prepare("INSERT INTO admin_audit_events(event_id,actor_email,action,target_type,target_id,request_id,outcome,summary,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),identity.email,"support.ticket.reply","support_ticket",reply[1],id,"success","پاسخ مدیریتی ثبت شد.",now)
 ]);
 return json(req,env,id,201,{accepted:true,request_id:id});
}
if(change&&req.method==="PATCH"){
 const p=await body(req);
 if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر است.",id));
 if(!STATUSES.has(p.value.status))return json(req,env,id,400,fail("invalid_status","وضعیت نامعتبر است.",id));
 const current=await env.DB.prepare("SELECT status FROM support_tickets WHERE id=?").bind(change[1]).first();
 if(!current)return json(req,env,id,404,fail("ticket_not_found","درخواست پیدا نشد.",id));
 if(current.status===p.value.status)return json(req,env,id,200,{accepted:true,changed:false,request_id:id});
 const now=new Date().toISOString();
 await env.DB.batch([
  env.DB.prepare("UPDATE support_tickets SET status=?,updated_at=? WHERE id=?").bind(p.value.status,now,change[1]),
  env.DB.prepare("INSERT INTO admin_audit_events(event_id,actor_email,action,target_type,target_id,request_id,outcome,summary,created_at) VALUES(?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),identity.email,"support.ticket.status_changed","support_ticket",change[1],id,"success","وضعیت درخواست تغییر کرد.",now)
 ]);
 return json(req,env,id,200,{accepted:true,changed:true,request_id:id});
}return json(req,env,id,404,fail("not_found","مسیر مدیریتی پیدا نشد.",id));}
function adminPage(identity,id){
  const nonce=token();
  const page=`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>مرکز پشتیبانی | MR_SIAVASH_AI</title><style nonce="${nonce}">
  *{box-sizing:border-box}body{margin:0;background:#0b100e;color:#e8f2eb;font:14px Tahoma,Arial,sans-serif}main{max-width:1180px;margin:auto;padding:28px 18px}.top{display:flex;justify-content:space-between;gap:16px;align-items:center;border-bottom:1px solid #26352b;padding-bottom:18px}.brand{color:#a4e8b4;font-weight:bold;letter-spacing:1px}.muted{color:#9aa99e;font-size:12px}.intro{padding:28px 0}.intro h1{font-size:clamp(28px,5vw,44px);margin:8px 0}.intro h1 span{color:#8fdda3}.layout{display:grid;grid-template-columns:minmax(250px,.8fr) minmax(0,1.8fr);gap:14px}.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:12px}.stat{display:grid;gap:5px;padding:12px;border:1px solid #26352b;border-radius:10px;background:#0b120d}.stat strong{font-size:22px;color:#a4e8b4}.audit-list{display:grid;gap:8px;margin-top:12px}.content-admin-revision-head,.content-admin-audit-head{margin-top:18px}.content-admin-grid{display:grid;grid-template-columns:minmax(230px,.7fr) minmax(0,1.5fr);gap:12px;margin-top:12px}.content-admin-list{display:grid;gap:7px;max-height:620px;overflow:auto}.content-admin-row{display:grid;gap:4px;padding:10px;border:1px solid #26352b;border-radius:9px;background:#0b120d;color:#e8f2eb;text-align:right}.content-admin-row small{color:#9aa99e}.content-admin-form{display:grid;gap:9px}.content-admin-form input,.content-admin-form textarea,.content-admin-form select{width:100%}.content-admin-form textarea{min-height:82px;resize:vertical}.content-admin-actions{display:flex;flex-wrap:wrap;gap:7px}.content-admin-actions .button{min-height:40px}@media(max-width:760px){.content-admin-grid{grid-template-columns:1fr}}.panel{border:1px solid #26352b;border-radius:14px;background:#111a14;padding:15px;min-width:0}.head{display:flex;justify-content:space-between;align-items:center;gap:10px}.items{display:grid;gap:7px;margin-top:12px}.ticket{display:grid;gap:5px;text-align:right;padding:11px;border:1px solid #26352b;border-radius:9px;background:#0b120d;color:#e8f2eb;cursor:pointer}.ticket small{color:#9aa99e}.button,input,select,textarea{border:1px solid #315d40;border-radius:8px;background:#14231a;color:#e8f2eb;padding:9px;font:inherit}.button{cursor:pointer}#ticketSearch{width:100%;margin-top:8px}#loadMore{width:100%;margin-top:8px}#loadOlderMessages,#loadOlderStatusHistory{width:100%;margin-top:8px}.messages{display:grid;gap:9px;max-height:480px;overflow:auto;padding:15px 0}.status-history{display:grid;gap:7px;margin:14px 0;padding:12px;border:1px solid #26352b;border-radius:10px;background:#0b120d}.status-history-item{display:grid;gap:3px;padding:7px 0;border-bottom:1px solid #26352b}.status-history-item:last-child{border-bottom:0}.status-history-item small{color:#9aa99e}.message{padding:11px;border:1px solid #26352b;border-radius:9px;background:#0b120d;white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere}.message.admin{border-color:#477d55;background:#14251a}.message small{display:block;color:#9fdfae;margin-bottom:5px}.form{display:grid;gap:9px}.form textarea{width:100%;min-height:95px;resize:vertical}.empty{padding:30px;text-align:center;color:#9aa99e}.error{color:#f0b2a7;font-size:12px;white-space:pre-wrap}@media(max-width:760px){.layout{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.items{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){.items{grid-template-columns:1fr}.top{align-items:flex-start;flex-direction:column}}
  </style></head><body><main><header class="top"><span class="brand">MR_SIAVASH_AI / SUPPORT CONSOLE</span><span class="muted">مدیر احراز هویت‌شده</span></header><section class="intro"><div class="muted">CUSTOMER CARE / PRIVATE INBOX</div><h1>مدیریت <span>درخواست‌های پشتیبانی</span></h1><p class="muted">مشاهده پیام‌ها، پاسخ‌گویی و مدیریت وضعیت درخواست‌ها</p></section><section class="panel" id="adminOverview" aria-labelledby="overviewHeading"><div class="head"><strong id="overviewHeading">نمای کلی سامانه</strong><span class="muted" id="dashboardStatus">در حال دریافت آمار...</span></div><div class="stats" id="dashboardStats"><article class="stat"><span class="muted">کل درخواست‌ها</span><strong>—</strong></article><article class="stat"><span class="muted">باز</span><strong>—</strong></article><article class="stat"><span class="muted">در حال بررسی</span><strong>—</strong></article><article class="stat"><span class="muted">منتظر کاربر</span><strong>—</strong></article><article class="stat"><span class="muted">بسته‌شده</span><strong>—</strong></article></div></section><section class="panel" id="auditPanel" aria-labelledby="auditHeading"><div class="head"><strong id="auditHeading">گزارش رویدادهای مدیریتی</strong><span class="muted" id="auditStatus">در حال دریافت...</span></div><div class="audit-list" id="auditEvents" aria-live="polite"></div><button class="button" id="loadMoreAudit" type="button" hidden>بارگذاری رویدادهای قدیمی‌تر</button></section><section class="panel" id="contentAdminPanel" aria-labelledby="contentAdminHeading"><div class="head"><strong id="contentAdminHeading">مدیریت و انتشار محتوا</strong><span class="muted" id="contentAdminStatus">انتشار عمومی فقط پس از تأیید و اقدام صریح انجام می‌شود.</span></div><div class="content-admin-grid"><aside><div class="head"><strong>فهرست محتوا</strong><button class="button" id="refreshContent" type="button">بروزرسانی</button></div><div class="content-admin-list" id="contentAdminList" aria-live="polite"></div></aside><form class="content-admin-form" id="contentAdminForm"><label for="contentSlug">نامک یکتا (پس از ایجاد ثابت است)</label><input id="contentSlug" maxlength="80" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required><label for="contentType">نوع محتوا</label><select id="contentType"><option value="lesson">درس آموزشی</option><option value="article">مقاله</option><option value="research-note">یادداشت پژوهشی</option><option value="project-showcase">معرفی پروژه</option><option value="tool-guide">راهنمای ابزار</option></select><label for="contentTitle">عنوان</label><input id="contentTitle" maxlength="120" required><label for="contentSummary">چکیده</label><textarea id="contentSummary" maxlength="1000" required></textarea><label for="contentBody">متن محتوا (متن ساده؛ حداکثر ۱۲٬۰۰۰ نویسه)</label><textarea id="contentBody" maxlength="12000" required></textarea><label for="contentTags">برچسب‌ها (با ویرگول جدا کن؛ حداکثر ۱۰ مورد)</label><input id="contentTags" maxlength="500"><label for="contentReferences">منابع HTTPS (هر پیوند در یک خط؛ حداکثر ۵ مورد)</label><textarea id="contentReferences" maxlength="6000"></textarea><div class="content-admin-actions"><button class="button" id="newContent" type="button">پیش‌نویس تازه</button><button class="button" type="submit">ذخیره نسخه</button><button class="button" id="contentReview" type="button">ارسال برای بازبینی</button><button class="button" id="contentApprove" type="button">تأیید</button><button class="button" id="contentPublish" type="button">انتشار عمومی</button><button class="button" id="contentArchive" type="button">بایگانی</button></div><small class="muted" id="contentVersion">نسخه جدید</small></form></div><div class="head content-admin-revision-head"><strong>تاریخچه نسخه‌های محتوا</strong><span class="muted" id="contentRevisionStatus">یک محتوا را انتخاب کن.</span></div><div class="audit-list" id="contentRevisionList" aria-live="polite"></div><div class="head content-admin-audit-head"><strong>گزارش تغییرات محتوا</strong><span class="muted" id="contentAuditStatus">در حال دریافت...</span></div><div class="audit-list" id="contentAuditEvents" aria-live="polite"></div></section><section class="layout"><aside class="panel"><div class="head"><strong>درخواست‌ها</strong><button class="button" id="refresh">بروزرسانی</button></div><p class="muted" id="status">در حال دریافت...</p><select id="filter" aria-label="فیلتر وضعیت"><option value="">همه وضعیت‌ها</option><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر کاربر</option><option value="resolved">بسته‌شده</option></select><input id="ticketSearch" type="search" maxlength="100" placeholder="جست‌وجو در کد، موضوع، ایمیل یا متن پیام" aria-label="جست‌وجوی درخواست"><div class="items" id="tickets"></div><button class="button" id="loadMore" type="button" hidden>بارگذاری درخواست‌های قدیمی‌تر</button></aside><section class="panel"><div id="empty" class="empty">برای مشاهده گفتگو، یک درخواست را انتخاب کن.</div><div id="detail" hidden><div class="head"><div><small class="muted" id="code"></small><h2 id="subject"></h2><p class="muted" id="meta"></p></div><select id="ticketStatus" aria-label="وضعیت درخواست"><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر کاربر</option><option value="resolved">بسته‌شده</option></select></div><div class="status-history" id="statusHistory" aria-label="تاریخچه تغییر وضعیت"></div><button class="button" id="loadOlderStatusHistory" type="button" hidden>بارگذاری تغییر وضعیت‌های قدیمی‌تر</button><button class="button" id="loadOlderMessages" type="button" hidden>بارگذاری پیام‌های قدیمی‌تر</button><div class="messages" id="messages"></div><form class="form" id="reply"><label for="replyText">پاسخ شما</label><textarea id="replyText" maxlength="4000" required></textarea><button class="button" type="submit">ارسال پاسخ</button></form></div><p class="error" id="error" role="status" aria-live="polite"></p></section></section><section class="panel" id="retentionPanel"><div class="head"><strong>سابقه پاک‌سازی نگهداری</strong><span class="muted" id="retentionStatus">در حال دریافت...</span></div><div class="items" id="retentionRuns"></div><button class="button" id="loadMoreRetention" type="button" hidden>بارگذاری اجراهای قدیمی‌تر</button></section></main><script nonce="${nonce}">
  const $=s=>document.querySelector(s);
let selected=null,nextCursor=null,loading=false,reloadRequested=false,searchTimer=null,messageCursor=null,messageLoading=false,statusCursor=null,statusLoading=false;
const labels={open:"باز",in_progress:"در حال بررسی",waiting_user:"منتظر کاربر",resolved:"بسته‌شده"};
async function api(path,options={}){const r=await fetch(path,{...options,credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error?.message||"درخواست ناموفق بود");return d}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
const auditActionLabels={"support.ticket.reply":"پاسخ پشتیبانی ثبت شد","support.ticket.status_changed":"وضعیت درخواست تغییر کرد"};
const contentStatusLabels={draft:"پیش‌نویس",review:"در انتظار بازبینی",approved:"تأییدشده",published:"منتشرشده",archived:"بایگانی‌شده"};
async function loadDashboard(){
 const root=$("#dashboardStats");
 try{
  const data=await api("/v1/admin/dashboard");
  const metrics=[
   ["کل درخواست‌ها",data.tickets.total],["باز",data.tickets.open],["در حال بررسی",data.tickets.in_progress],
   ["منتظر کاربر",data.tickets.waiting_user],["بسته‌شده",data.tickets.resolved],
   ["پیام‌ها",data.messages.total],["محدودیت‌های فعال",data.rateLimits.active],
   ["رویدادهای Audit",data.audit.total],["دوره نگهداری (روز)",data.retention.days]
  ];
  root.replaceChildren();
  for(const [label,value] of metrics){const item=el("article","stat");const display=value===null||value===undefined?"—":Number(value).toLocaleString("fa-IR");item.append(el("span","muted",label),el("strong","",display));root.append(item);}
  const lastRun=data.retention.lastCompletedAt&&Number.isFinite(Date.parse(data.retention.lastCompletedAt))
   ?new Date(data.retention.lastCompletedAt).toLocaleString("fa-IR"):"ثبت نشده";
  $("#dashboardStatus").textContent="آمار تجمیعی به‌روزرسانی شد · آخرین پاک‌سازی: "+lastRun;
 }catch(error){$("#dashboardStatus").textContent="آمار در دسترس نیست";}
}
let auditCursor=null,auditLoading=false,auditReloadRequested=false;
async function loadAudit({append=false}={}){
 if(auditLoading){if(!append)auditReloadRequested=true;return}
 auditLoading=true;
 const root=$("#auditEvents");
 try{
  if(!append){auditCursor=null;root.replaceChildren();$("#loadMoreAudit").hidden=true;}
  const params=new URLSearchParams({limit:"30"});
  if(append&&auditCursor)params.set("cursor",auditCursor);
  const data=await api("/v1/admin/audit-events?"+params.toString());
  for(const event of data.events){
   const item=el("article","message");
   const timestamp=typeof event.created_at==="string"&&Number.isFinite(Date.parse(event.created_at))?new Date(event.created_at).toLocaleString("fa-IR"):"زمان نامشخص";
   item.append(el("strong","",auditActionLabels[event.action]||event.action),el("small","",timestamp+" · "+event.actor_email),el("p","",event.summary));
   root.append(item);
  }
  auditCursor=data.next_cursor||null;
  $("#loadMoreAudit").hidden=!data.has_more;
  $("#auditStatus").textContent=data.count+" رویداد در این صفحه"+(data.has_more?" · رویدادهای قدیمی‌تر موجود است":"");
  if(!data.events.length&&!append)root.append(el("p","empty","هنوز رویداد مدیریتی ثبت نشده است"));
 }catch(error){$("#auditStatus").textContent="گزارش رویدادها در دسترس نیست";}
 finally{
  auditLoading=false;
  if(auditReloadRequested){auditReloadRequested=false;loadAudit().catch(()=>{});}
 }
}
function appendStatusHistory(events,prepend=false){
 const root=$("#statusHistory"),items=Array.isArray(events)?events:[];
 if(items.length){const empty=root.querySelector(".status-history-empty");if(empty)empty.remove();}
 const fragment=document.createDocumentFragment();
 for(const event of items){
  const item=el("article","status-history-item");
  const transition=event.from_status
   ? (labels[event.from_status]||"نامشخص")+" ← "+(labels[event.to_status]||"نامشخص")
   : "درخواست ثبت شد · "+(labels[event.to_status]||"نامشخص");
  const timestamp=typeof event.created_at==="string"&&Number.isFinite(Date.parse(event.created_at))
   ? new Date(event.created_at).toLocaleString("fa-IR") : "زمان نامشخص";
  item.append(el("strong","",transition),el("small","",timestamp));
  fragment.append(item);
 }
 if(prepend)root.prepend(fragment);else root.append(fragment);
 if(!items.length&&!root.children.length)root.append(el("p","muted status-history-empty","سابقه تغییر وضعیت موجود نیست"));
}
let retentionCursor=null,retentionLoading=false,retentionReloadRequested=false;
async function loadRetention({append=false}={}){
 if(retentionLoading){if(!append)retentionReloadRequested=true;return}
 retentionLoading=true;
 const root=$("#retentionRuns");
 try{
  if(!append){retentionCursor=null;root.replaceChildren();$("#loadMoreRetention").hidden=true;}
  const params=new URLSearchParams({limit:"30"});
  if(append&&retentionCursor)params.set("cursor",retentionCursor);
  const d=await api("/v1/admin/support/retention-runs?"+params.toString());
  for(const r of d.runs){const item=el("article","message");item.append(el("strong","",new Date(r.completed_at).toLocaleString("fa-IR")),el("small","",r.retention_days+" روز · تیکت "+r.deleted_support_tickets+" · درخواست‌های تکراری "+r.deleted_idempotency_records+" · محدودیت‌ها "+r.deleted_rate_limit_buckets));root.append(item)}
  retentionCursor=d.next_cursor||null;
  $("#loadMoreRetention").hidden=!d.has_more;
  $("#retentionStatus").textContent=d.count+" اجرا در این صفحه"+(d.has_more?" · سوابق قدیمی‌تر موجود است":"");
  if(!d.runs.length&&!append)root.append(el("p","empty","هنوز اجرای موفقی ثبت نشده است"));
 }finally{
  retentionLoading=false;
  if(retentionReloadRequested){retentionReloadRequested=false;loadRetention().catch(e=>$("#error").textContent=e.message);}
 }
}
function appendTicket(t,root){const b=el("button","ticket");b.type="button";b.append(el("strong","",t.subject),el("small","",t.ticket_code+" · "+(labels[t.status]||t.status)),el("small","",t.category));b.addEventListener("click",()=>open(t.id).catch(e=>$("#error").textContent=e.message));root.append(b)}
async function load({append=false}={}){
 if(loading){if(!append)reloadRequested=true;return}
 loading=true;
 const root=$("#tickets");
 try{
  if(!append){nextCursor=null;root.replaceChildren();$("#loadMore").hidden=true;}
  const params=new URLSearchParams(),filter=$("#filter").value,query=$("#ticketSearch").value.trim();
  if(filter)params.set("status",filter);
  if(query)params.set("q",query);
  params.set("limit","30");
  if(append&&nextCursor)params.set("cursor",nextCursor);
  const d=await api("/v1/admin/support/tickets?"+params.toString());
  for(const ticket of d.tickets)appendTicket(ticket,root);
  nextCursor=d.next_cursor||null;
  $("#loadMore").hidden=!d.has_more;
  $("#status").textContent=d.count+" درخواست در این صفحه"+(d.has_more?" · موارد بیشتری موجود است":"");
  if(!d.tickets.length&&!append)root.append(el("p","empty","درخواستی وجود ندارد"));
 }finally{
  loading=false;
  if(reloadRequested){reloadRequested=false;load().catch(e=>$("#error").textContent=e.message);}
 }
}
async function open(id,{append=false,cursor=null}={}){
 if(!append){selected=id;messageCursor=null;}
 const requestedId=id,params=new URLSearchParams({limit:"50"});
 if(append&&cursor)params.set("cursor",cursor);
 const d=await api("/v1/admin/support/tickets/"+id+"?"+params.toString());
 if(selected!==requestedId)return;
 if(!append){
  $("#empty").hidden=true;$("#detail").hidden=false;
  $("#code").textContent=d.ticket.ticket_code;$("#subject").textContent=d.ticket.subject;
  $("#meta").textContent=d.ticket.category+" · "+(d.ticket.contact_email||"بدون ایمیل تماس");
  $("#ticketStatus").value=d.ticket.status;
  const historyRoot=$("#statusHistory");
   historyRoot.replaceChildren();
   appendStatusHistory(d.status_history);
   statusCursor=d.status_history_next_cursor||null;
   $("#loadOlderStatusHistory").hidden=!d.status_history_has_more;
 }
 const root=$("#messages"),previousHeight=root.scrollHeight,previousTop=root.scrollTop;
 if(!append)root.replaceChildren();
 const fragment=document.createDocumentFragment();
 for(const m of d.messages){
  const box=el("article","message "+m.sender_role);
  box.append(el("small","",({user:"کاربر",assistant:"ربات",admin:"پشتیبانی"})[m.sender_role]||m.sender_role),document.createTextNode(m.body));
  fragment.append(box);
 }
 if(append)root.prepend(fragment);else root.append(fragment);
 if(append)root.scrollTop=previousTop+(root.scrollHeight-previousHeight);
 messageCursor=d.next_cursor||null;
 $("#loadOlderMessages").hidden=!d.has_more;
}
$("#refresh").addEventListener("click",()=>Promise.all([load(),loadRetention(),loadDashboard(),loadAudit()]).catch(e=>$("#error").textContent=e.message));
$("#filter").addEventListener("change",()=>load().catch(e=>$("#error").textContent=e.message));
$("#ticketSearch").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>load().catch(e=>$("#error").textContent=e.message),250)});
$("#loadMore").addEventListener("click",()=>load({append:true}).catch(e=>$("#error").textContent=e.message));
$("#loadMoreRetention").addEventListener("click",()=>loadRetention({append:true}).catch(e=>$("#error").textContent=e.message));
$("#loadMoreAudit").addEventListener("click",()=>loadAudit({append:true}));
$("#loadOlderMessages").addEventListener("click",async()=>{if(!selected||!messageCursor||messageLoading)return;messageLoading=true;const button=$("#loadOlderMessages"),id=selected,cursor=messageCursor;button.disabled=true;try{await open(id,{append:true,cursor})}catch(e){$("#error").textContent=e.message}finally{messageLoading=false;button.disabled=false}});

$("#loadOlderStatusHistory").addEventListener("click",async()=>{if(!selected||!statusCursor||statusLoading)return;statusLoading=true;const button=$("#loadOlderStatusHistory"),id=selected,cursor=statusCursor;button.disabled=true;try{const params=new URLSearchParams({status_limit:"50",status_cursor:cursor});const page=await api("/v1/admin/support/tickets/"+id+"?"+params.toString());if(selected!==id)return;appendStatusHistory(page.status_history,true);statusCursor=page.status_history_next_cursor||null;button.hidden=!page.status_history_has_more;}catch(e){$("#error").textContent=e.message}finally{statusLoading=false;button.disabled=false}});
$("#ticketStatus").addEventListener("change",async e=>{if(!selected)return;try{await api("/v1/admin/support/tickets/"+selected+"/status",{method:"PATCH",body:JSON.stringify({status:e.target.value})});await load();await open(selected)}catch(x){$("#error").textContent=x.message}});
$("#reply").addEventListener("submit",async e=>{e.preventDefault();if(!selected)return;const input=$("#replyText"),message=input.value.trim();if(!message)return;try{await api("/v1/admin/support/tickets/"+selected+"/messages",{method:"POST",body:JSON.stringify({message})});input.value="";await open(selected);await load()}catch(x){$("#error").textContent=x.message}});

let selectedContent=null;
function setContentActions(){
 const status=selectedContent?.status;
 $("#contentReview").hidden=!["draft","review","approved"].includes(status);
 $("#contentReview").textContent=status==="review"?"بازگشت به پیش‌نویس":status==="approved"?"بازگشت به بازبینی":"ارسال برای بازبینی";
 $("#contentApprove").hidden=status!=="review";
 $("#contentPublish").hidden=status!=="approved";
 $("#contentArchive").hidden=status!=="published";
 for(const selector of ["#contentType","#contentTitle","#contentSummary","#contentBody","#contentTags","#contentReferences"])
  $(selector).disabled=Boolean(selectedContent&&["published","archived"].includes(status));
 $("#contentSlug").disabled=Boolean(selectedContent);
 $("#contentVersion").textContent=selectedContent?"نسخه "+selectedContent.version+" · "+(contentStatusLabels[status]||status):"پیش‌نویس جدید";
}
function resetContentForm(){
 selectedContent=null;
 $("#contentAdminForm").reset();
 $("#contentRevisionList").replaceChildren();
 $("#contentRevisionStatus").textContent="یک محتوا را انتخاب کن.";
 setContentActions();
}
function fillContentForm(item){
 selectedContent=item;
 $("#contentSlug").value=item.slug;
 $("#contentType").value=item.type;
 $("#contentTitle").value=item.title;
 $("#contentSummary").value=item.summary;
 $("#contentBody").value=item.body;
 $("#contentTags").value=(item.tags||[]).join("، ");
 $("#contentReferences").value=(item.references||[]).join("\n");
 setContentActions();
 loadContentRevisions(item.id);
}
async function loadContentAdmin(){
 const root=$("#contentAdminList");
 root.replaceChildren();
 try{
  const data=await api("/v1/admin/content?limit=50");
  for(const item of data.items){
   const button=el("button","content-admin-row");
   button.type="button";
   button.append(el("strong","",item.title),el("small","",item.slug+" · "+(contentStatusLabels[item.status]||item.status)+" · v"+item.version));
   button.setAttribute("aria-pressed",String(selectedContent?.id===item.id));
   button.addEventListener("click",async()=>{
    try{const detail=await api("/v1/admin/content?limit=50");const fresh=detail.items.find(row=>row.id===item.id);if(!fresh)throw Error("محتوا دیگر در دسترس نیست.");fillContentForm(fresh);await loadContentAdmin();}
    catch(error){$("#contentAdminStatus").textContent=error.message;}
   });
   root.append(button);
  }
  if(!data.items.length)root.append(el("p","muted","هنوز محتوایی ثبت نشده است."));
  $("#contentAdminStatus").textContent=data.count+" مورد در فهرست";
 }catch(error){$("#contentAdminStatus").textContent="فهرست محتوا در دسترس نیست";}
}

async function loadContentRevisions(id){
 const root=$("#contentRevisionList");
 root.replaceChildren();
 if(!id){$("#contentRevisionStatus").textContent="یک محتوا را انتخاب کن.";return;}
 try{
  const data=await api("/v1/admin/content/"+id+"/revisions?limit=50");
  for(const revision of data.items){
   const item=el("article","message");
   const timestamp=typeof revision.created_at==="string"&&Number.isFinite(Date.parse(revision.created_at))
    ?new Date(revision.created_at).toLocaleString("fa-IR"):"زمان نامشخص";
   item.append(
    el("strong","", "نسخه "+revision.revision+" · "+(contentStatusLabels[revision.status]||revision.status)),
    el("small","", (revision.editor_email||"مدیر")+ " · "+timestamp+" · "+revision.action)
   );
   root.append(item);
  }
  $("#contentRevisionStatus").textContent=data.items.length+" نسخه ثبت‌شده";
  if(!data.items.length)root.append(el("p","muted","تاریخچه‌ای ثبت نشده است."));
 }catch(error){$("#contentRevisionStatus").textContent="تاریخچه نسخه در دسترس نیست";}
}

async function loadContentAudit(){
 const root=$("#contentAuditEvents");
 root.replaceChildren();
 try{
  const data=await api("/v1/admin/content-audit-events?limit=20");
  for(const event of data.events){
   const item=el("article","message");
   const time=typeof event.created_at==="string"&&Number.isFinite(Date.parse(event.created_at))?new Date(event.created_at).toLocaleString("fa-IR"):"زمان نامشخص";
   item.append(el("strong","",event.summary),el("small","",event.actor_email+" · "+time));
   root.append(item);
  }
  $("#contentAuditStatus").textContent=data.events.length+" رویداد اخیر";
  if(!data.events.length)root.append(el("p","muted","هنوز رویدادی ثبت نشده است."));
 }catch(error){$("#contentAuditStatus").textContent="گزارش محتوا در دسترس نیست";}
}
$("#newContent").addEventListener("click",resetContentForm);
$("#refreshContent").addEventListener("click",()=>Promise.all([loadContentAdmin(),loadContentAudit()]));
$("#contentAdminForm").addEventListener("submit",async event=>{
 event.preventDefault();
 const value={
  slug:$("#contentSlug").value.trim(),
  type:$("#contentType").value,
  title:$("#contentTitle").value,
  summary:$("#contentSummary").value,
  body:$("#contentBody").value,
  tags:$("#contentTags").value.split(/[,،;؛\r\n]+/).map(x=>x.trim()).filter(Boolean),
  references:$("#contentReferences").value.split("\n").map(x=>x.trim()).filter(Boolean)
 };
 try{
  const result=selectedContent
   ?await api("/v1/admin/content/"+selectedContent.id,{method:"PATCH",body:JSON.stringify({...value,version:selectedContent.version})})
   :await api("/v1/admin/content",{method:"POST",body:JSON.stringify(value)});
  fillContentForm(result.item);
  $("#contentAdminStatus").textContent="نسخه "+result.item.version+" با موفقیت ذخیره شد.";
  await Promise.all([loadContentAdmin(),loadContentAudit()]);
 }catch(error){$("#contentAdminStatus").textContent=error.message;}
});
async function changeContentStatus(target){
 if(!selectedContent)return;
 try{
  const result=await api("/v1/admin/content/"+selectedContent.id+"/status",{method:"POST",body:JSON.stringify({status:target,version:selectedContent.version})});
  fillContentForm(result.item);
  $("#contentAdminStatus").textContent="وضعیت محتوا: "+(contentStatusLabels[result.item.status]||result.item.status);
  await Promise.all([loadContentAdmin(),loadContentAudit()]);
 }catch(error){$("#contentAdminStatus").textContent=error.message;}
}
$("#contentReview").addEventListener("click",()=>changeContentStatus(selectedContent?.status==="review"?"draft":"review"));
$("#contentApprove").addEventListener("click",()=>changeContentStatus("approved"));
$("#contentPublish").addEventListener("click",()=>{if(window.confirm("این محتوا پس از انتشار برای عموم قابل مشاهده خواهد بود. انتشار انجام شود؟"))changeContentStatus("published");});
$("#contentArchive").addEventListener("click",()=>changeContentStatus("archived"));

Promise.all([load(),loadRetention(),loadDashboard(),loadAudit(),loadContentAdmin(),loadContentAudit()]).catch(e=>{$('#status').textContent='خطا در بارگذاری';$('#error').textContent=e.message});
  </script></body></html>`;
  return new Response(page,{status:200,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'","X-Request-ID":id}});
}
const MODULE_CATEGORIES=new Set(["ai","dev","learn","create","workspace"]);
function listModules(req,env,id,url){
 const category=url.searchParams.get("category");
 const rawLimit=url.searchParams.get("limit");
 const rawCursor=url.searchParams.get("cursor");
 const limitValue=rawLimit===null?20:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const offset=rawCursor===null?0:/^\d{1,6}$/.test(rawCursor)?Number(rawCursor):NaN;
 if((category!==null&&!MODULE_CATEGORIES.has(category))||!Number.isInteger(limitValue)||limitValue<1||limitValue>50||!Number.isInteger(offset)||offset<0)
  return json(req,env,id,400,fail("invalid_module_query","پارامترهای فهرست ماژول‌ها نامعتبر هستند.",id));
 const modules=MODULE_KNOWLEDGE.filter(x=>category===null||x.category===category);
 if(offset>modules.length)return json(req,env,id,400,fail("invalid_module_cursor","نشانگر صفحه معتبر نیست.",id));
 const page=modules.slice(offset,offset+limitValue).map(x=>({id:x.id,title:x.title,category:x.category,availability:x.type==="LOCAL"?"available":x.type==="BETA"?"preview":"planned",summary:x.description}));
 const next=offset+page.length<modules.length?String(offset+page.length):null;
 return json(req,env,id,200,{items:page,nextCursor:next});
}
async function cleanupExpiredRecords(env,scheduledTime){
 if(!env.DB)throw new Error("D1 binding is required for scheduled cleanup.");
 const retentionDays=configuredSupportRetention(env);
 if(retentionDays===null)throw new Error("SUPPORT_RETENTION_DAYS must be explicitly configured between 30 and 365 before scheduled cleanup.");
 const now=new Date(),nowIso=now.toISOString(),cutoff=new Date(now.getTime()-retentionDays*86400000).toISOString(),nowSeconds=Math.floor(now.getTime()/1000);
 const scheduledIso=Number.isFinite(scheduledTime)?new Date(scheduledTime).toISOString():null;
 // Insert aggregate counts and perform all deletes in one D1 batch. A failed
 // batch rolls back both the audit row and every deletion.
 return env.DB.batch([
  env.DB.prepare("INSERT INTO support_retention_runs(id,scheduled_time,completed_at,retention_days,deleted_support_tickets,deleted_idempotency_records,deleted_rate_limit_buckets) VALUES(?,?,?,?,(SELECT COUNT(*) FROM support_tickets WHERE updated_at < ?),((SELECT COUNT(*) FROM workspace_idempotency WHERE expires_at <= ?)+(SELECT COUNT(*) FROM support_message_idempotency WHERE expires_at <= ?)),(SELECT COUNT(*) FROM api_rate_limits WHERE expires_at <= ?))").bind(crypto.randomUUID(),scheduledIso,nowIso,retentionDays,cutoff,nowIso,nowIso,nowSeconds),
  env.DB.prepare("DELETE FROM support_tickets WHERE updated_at < ?").bind(cutoff),
  env.DB.prepare("DELETE FROM workspace_idempotency WHERE expires_at <= ?").bind(nowIso),
  env.DB.prepare("DELETE FROM support_message_idempotency WHERE expires_at <= ?").bind(nowIso),
  env.DB.prepare("DELETE FROM api_rate_limits WHERE expires_at <= ?").bind(nowSeconds)
 ]);
}
function configuredSupportRetention(env){const days=Number(env.SUPPORT_RETENTION_DAYS??0);return Number.isInteger(days)&&days>=30&&days<=365?days:null;}
async function ready(env){try{if(!env.DB)return false;const result=await env.DB.prepare("SELECT 1 AS ok").first();if(result?.ok!==1)return false;for(const table of ["support_message_idempotency","admin_audit_events","content_entries","content_revisions","admin_content_audit_events"])await env.DB.prepare("SELECT 1 AS ok FROM "+table+" LIMIT 1").first();return true;}catch{return false;}}
export default{async fetch(req,env){const id=requestIdFor(req);try{const u=new URL(req.url);if(req.method==="OPTIONS")return preflight(req,env,id);if(!["GET","POST","PATCH"].includes(req.method))return json(req,env,id,405,fail("method_not_allowed","روش درخواست پشتیبانی نمی‌شود.",id));if(u.pathname==="/admin"&&req.method==="GET"){const identity=await adminIdentity(req,env);if(!identity)return json(req,env,id,401,fail("admin_auth_required","دسترسی مدیریتی تأیید نشد.",id));return adminPage(identity,id);}if(u.pathname==="/v1/health/live"&&req.method==="GET")return json(req,env,id,200,{status:"ok",service:SERVICE,request_id:id});if(u.pathname==="/v1/health/ready"&&req.method==="GET"){const ok=await ready(env);const retentionDays=configuredSupportRetention(env);return json(req,env,id,ok?200:503,{status:ok?"ready":"not_ready",service:SERVICE,dependencies:{database:ok?"ready":"unavailable"},features:{publicSupport:ok&&retentionDays!==null,supportTracking:ok,supportConsentRequired:true,supportRetentionDays:retentionDays},request_id:id});}if(u.pathname==="/v1/content"&&req.method==="GET")return await listPublishedContent(req,env,id,u);const publishedContent=/^\/v1\/content\/([a-z0-9-]{3,80})$/.exec(u.pathname);if(publishedContent&&req.method==="GET")return await readPublishedContent(req,env,id,publishedContent[1]);if(u.pathname==="/v1/modules"&&req.method==="GET")return await listModules(req,env,id,u);if(u.pathname==="/v1/assistant/chat"&&req.method==="POST")return await assistant(req,env,id);if(u.pathname==="/v1/assistant/chat/stream"&&req.method==="POST")return await assistantStream(req,env,id);if(u.pathname==="/v1/support/tickets"&&req.method==="POST"){const p=await body(req);if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر است.",id));if(p.value.consent!==true)return json(req,env,id,400,fail("consent_required","برای ثبت درخواست، تأیید اطلاعیهٔ حریم خصوصی لازم است.",id));if(configuredSupportRetention(env)===null)return json(req,env,id,503,fail("support_retention_required","ثبت درخواست جدید تا زمان تعیین دوره نگهداری امن فعال نیست.",id));return await createTicket(req,env,id,p.value);}const t=/^\/v1\/support\/tickets\/([A-Z0-9-]{8,20})(\/messages)?$/.exec(u.pathname);if(t)return await publicTicket(req,env,id,t[1],Boolean(t[2]));if(u.pathname.startsWith("/v1/admin/"))return await admin(req,env,id,u.pathname);return json(req,env,id,404,fail("not_found","مسیر API پیدا نشد.",id));}catch(error){try{console.error(JSON.stringify({event:"gateway_request_failed",request_id:id,method:req.method,error_name:String(error?.name||"Error").slice(0,48)}));}catch{}return json(req,env,id,503,fail("service_unavailable","سرویس موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کن.",id));}},async scheduled(controller,env){
 const results=await cleanupExpiredRecords(env,controller?.scheduledTime);
 const changes=Array.isArray(results)?results.slice(1).map(result=>Number(result?.meta?.changes??0)):[];
 const scheduledTime=Number.isFinite(controller?.scheduledTime)?new Date(controller.scheduledTime).toISOString():null;
 console.info(JSON.stringify({
  event:"support_retention_cleanup_completed",
  scheduled_time:scheduledTime,
  retention_days:configuredSupportRetention(env),
  deleted:{
   support_tickets:changes[0]??0,
   idempotency_records:(changes[1]??0)+(changes[2]??0),
   rate_limit_buckets:changes[3]??0
  }
 }));
}};