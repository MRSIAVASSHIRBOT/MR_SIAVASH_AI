import { createAssistantProvider } from "./assistant-provider.js";
import { handleHubRelayAdmin, handleHubRelayConnector, handleHubRelayPublic } from "./hub-relay.js";
"use strict";
const SERVICE="mr-siavash-ai-gateway";
const METHODS=new Set(["GET","POST","PATCH"]);
const HEADERS=new Set(["content-type","authorization","x-request-id","idempotency-key","x-relay-poll-credential"]);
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
const ownerJson=(req,id,status,data)=>{
 const h=new Headers({"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'","X-Request-ID":id});
 if(status===405)h.set("Allow","GET, POST, PATCH, OPTIONS");
 if(status===429)h.set("Retry-After","60");
 return new Response(JSON.stringify(data),{status,headers:h});
};
function withGatewayCors(req,env,response){
 if(!(response instanceof Response))return response;
 const origin=req.headers.get("Origin");
 if(!origin||!origins(env).has(origin))return response;
 const headers=new Headers(response.headers);
 headers.set("Access-Control-Allow-Origin",origin);
 headers.set("Access-Control-Allow-Credentials","true");
 headers.set("Vary","Origin");
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
function origins(env){return new Set((env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(x=>{try{const u=new URL(x);return u.origin===x&&["https:","http:"].includes(u.protocol);}catch{return false;}}));}
function preflight(req,env,id){const origin=req.headers.get("Origin"),method=req.headers.get("Access-Control-Request-Method"),headers=(req.headers.get("Access-Control-Request-Headers")||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);if(!origin||!origins(env).has(origin)||!METHODS.has(method)||headers.some(x=>!HEADERS.has(x)||!/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(x)))return json(req,env,id,403,fail("cors_preflight_rejected","CORS preflight rejected.",id));const h=new Headers({"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Credentials":"true","Access-Control-Allow-Methods":"GET, POST, PATCH","Access-Control-Allow-Headers":"content-type, authorization, x-request-id, idempotency-key, x-relay-poll-credential","Access-Control-Max-Age":"600","Vary":"Origin","X-Request-ID":id});return new Response(null,{status:204,headers:h});}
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
const FRASO_BRIDGE_URL="https://mr-siavash-el-ir-bot.mrsiavashirbot.workers.dev/external/fraso/drafts";
const FRASO_DRAFT_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function frasoBridgeConfigured(env){return typeof env.ELAI_FRASO_BRIDGE_SECRET==="string"&&env.ELAI_FRASO_BRIDGE_SECRET.length>=48;}
function sameOriginOwnerRequest(req){const origin=req.headers.get("Origin");return typeof origin==="string"&&origin===new URL(req.url).origin;}
function frasoOwnerAllowed(env,identity){return typeof env.FRASO_ADMIN_EMAILS==="string"&&env.FRASO_ADMIN_EMAILS.split(",").map(value=>value.trim().toLowerCase()).filter(Boolean).includes(identity?.email||"");}
async function callFrasoBridge(env,{method,path="",textValue}){
 if(!frasoBridgeConfigured(env))throw new Error("fraso_bridge_not_configured");
 const headers={"X-ELAI-Bridge-Key":env.ELAI_FRASO_BRIDGE_SECRET,"Accept":"application/json"};
 const options={method,headers,redirect:"error",signal:AbortSignal.timeout(8000)};
 if(method==="POST"){headers["Content-Type"]="application/json";options.body=JSON.stringify({text:textValue});}
 const response=await fetch(FRASO_BRIDGE_URL+path,options);
 const payload=await response.json().catch(()=>null);
 return {response,payload};
}
async function adminFraso(req,env,id,identity,path){
 if(path==="/v1/admin/fraso/status"){
  if(!frasoOwnerAllowed(env,identity))return ownerJson(req,id,403,fail("fraso_owner_access_required","این حساب در فهرست دسترسی اختصاصی فراسو نیست.",id));
  if(req.method!=="GET")return ownerJson(req,id,405,fail("method_not_allowed","روش درخواست پشتیبانی نمی‌شود.",id));
  return ownerJson(req,id,200,{bridge_configured:frasoBridgeConfigured(env),publish_requires_telegram_confirmation:true,direct_publish:false,request_id:id});
 }
 if(path==="/v1/admin/fraso/drafts"&&req.method==="POST"){
  if(!frasoOwnerAllowed(env,identity))return ownerJson(req,id,403,fail("fraso_owner_access_required","این حساب در فهرست دسترسی اختصاصی فراسو نیست.",id));
  if(!sameOriginOwnerRequest(req))return ownerJson(req,id,403,fail("same_origin_required","درخواست باید از پنل امن سایت ارسال شود.",id));
  if(!frasoBridgeConfigured(env))return ownerJson(req,id,503,fail("fraso_bridge_not_configured","پل امن سروربه‌سرور هنوز پیکربندی نشده است.",id));
  const parsed=await body(req,8192);
  if(!parsed.ok)return ownerJson(req,id,parsed.status,fail("invalid_fraso_payload","بدنه پیش‌نویس نامعتبر یا بیش از حد بزرگ است.",id));
  if(Object.keys(parsed.value).sort().join(",")!=="text"||typeof parsed.value.text!=="string"||!parsed.value.text.trim()||parsed.value.text.length>3800||parsed.value.text.includes("\u0000"))
   return ownerJson(req,id,400,fail("invalid_fraso_text","متن پست باید بین ۱ تا ۳۸۰۰ نویسه باشد.",id));
  if(!await limit(env.DB,"admin-fraso-draft",req,5))return ownerJson(req,id,429,fail("rate_limited","تعداد درخواست‌های پیش‌نویس زیاد شده است؛ کمی بعد دوباره تلاش کن.",id));
  let upstream;
  try{upstream=await callFrasoBridge(env,{method:"POST",textValue:parsed.value.text});}
  catch(error){
   console.error(JSON.stringify({event:"fraso_bridge_request",request_id:id,operation:"create_draft",outcome:"transport_error",reason:error?.name==="TimeoutError"?"timeout":"unavailable"}));
   return ownerJson(req,id,503,fail("fraso_bridge_unavailable","پاسخی قطعی از پل فراسو دریافت نشد؛ پیش از تلاش دوباره، پیام خصوصی ربات را بررسی کن.",id));
  }
  if(!upstream.response.ok){
   const code=upstream.response.status===400?"invalid_fraso_text":upstream.response.status===409?"fraso_channel_not_ready":upstream.response.status===503?"fraso_bridge_unavailable":"fraso_bridge_rejected";
   const status=upstream.response.status===400?400:upstream.response.status===409?409:upstream.response.status===503?503:502;
   console.warn(JSON.stringify({event:"fraso_bridge_request",request_id:id,operation:"create_draft",outcome:"rejected",upstream_status:upstream.response.status}));
   return ownerJson(req,id,status,fail(code,"پیش‌نویس در EL_AI ایجاد نشد؛ وضعیت اتصال و دسترسی کانال را بررسی کن.",id));
  }
  const created=upstream.payload;
  if(!created||created.ok!==true||created.status!=="post_draft_created"||!FRASO_DRAFT_ID.test(created.post_id||"")){
   console.error(JSON.stringify({event:"fraso_bridge_request",request_id:id,operation:"create_draft",outcome:"invalid_upstream_response"}));
   return ownerJson(req,id,502,fail("fraso_bridge_invalid_response","پاسخ پل فراسو قابل تأیید نبود؛ پیش از ارسال مجدد، پیام ربات را بررسی کن.",id));
  }
  console.info(JSON.stringify({event:"fraso_draft_created",request_id:id,post_id:created.post_id,confirmation:"telegram_owner",direct_publish:false}));
  return ownerJson(req,id,201,{ok:true,status:"post_draft_created",post_id:created.post_id,confirmation:"telegram_owner",request_id:id});
 }
 const match=/^\/v1\/admin\/fraso\/drafts\/([0-9a-f-]{36})$/i.exec(path);
 if(match){
  if(!frasoOwnerAllowed(env,identity))return ownerJson(req,id,403,fail("fraso_owner_access_required","این حساب در فهرست دسترسی اختصاصی فراسو نیست.",id));
  if(req.method!=="GET")return ownerJson(req,id,405,fail("method_not_allowed","روش درخواست پشتیبانی نمی‌شود.",id));
  if(!FRASO_DRAFT_ID.test(match[1]))return ownerJson(req,id,400,fail("invalid_post_id","شناسه پیش‌نویس معتبر نیست.",id));
  if(!frasoBridgeConfigured(env))return ownerJson(req,id,503,fail("fraso_bridge_not_configured","پل امن سروربه‌سرور هنوز پیکربندی نشده است.",id));
  let upstream;
  try{upstream=await callFrasoBridge(env,{method:"GET",path:"/"+match[1]});}
  catch(error){
   console.error(JSON.stringify({event:"fraso_bridge_request",request_id:id,operation:"read_status",outcome:"transport_error",reason:error?.name==="TimeoutError"?"timeout":"unavailable"}));
   return ownerJson(req,id,503,fail("fraso_bridge_unavailable","دریافت وضعیت پیش‌نویس از EL_AI ممکن نشد.",id));
  }
  if(!upstream.response.ok){
   const status=upstream.response.status===404?404:upstream.response.status===503?503:502;
   return ownerJson(req,id,status,fail(status===404?"fraso_draft_not_found":"fraso_bridge_unavailable","وضعیت پیش‌نویس در دسترس نیست.",id));
  }
  const value=upstream.payload;
  const states=new Set(["pending","sending","sent","failed","cancelled","delivery_unknown"]);
  if(!value||value.ok!==true||!states.has(value.status))return ownerJson(req,id,502,fail("fraso_bridge_invalid_response","پاسخ وضعیت پیش‌نویس معتبر نیست.",id));
  return ownerJson(req,id,200,{
   ok:true,status:value.status,
   expiresAt:Number.isSafeInteger(value.expiresAt)?value.expiresAt:null,
   publishedAt:Number.isSafeInteger(value.publishedAt)?value.publishedAt:null,
   telegramMessageId:Number.isSafeInteger(value.telegramMessageId)?value.telegramMessageId:null,
   request_id:id
  });
 }
 if(path==="/v1/admin/fraso/drafts")return frasoOwnerAllowed(env,identity)?ownerJson(req,id,405,fail("method_not_allowed","روش درخواست پشتیبانی نمی‌شود.",id)):ownerJson(req,id,403,fail("fraso_owner_access_required","این حساب در فهرست دسترسی اختصاصی فراسو نیست.",id));
 return null;
}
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

const CONTENT_TYPES=new Set(["article","lesson","research-note","project-showcase","tool-guide"]);
const CONTENT_STATUSES=new Set(["draft","review","approved","published","archived"]);
const CONTENT_TRANSITIONS={
 draft:new Set(["draft","review"]),
 review:new Set(["review","draft","approved"]),
 approved:new Set(["approved","review","published"]),
 published:new Set(["published","archived"]),
 archived:new Set(["archived","draft"])
};
const CONTENT_SLUG_PATTERN=/^[a-z0-9](?:[a-z0-9-]{1,98}[a-z0-9])$/;
const CONTENT_CATEGORY_PATTERN=/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/;
function decodeContentCursor(value){
 if(typeof value!=="string"||value.length>160)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const publishedAt=value.slice(0,separator),id=value.slice(separator+1);
 if(publishedAt.length!==24||!Number.isFinite(Date.parse(publishedAt))||!REQUEST_ID_PATTERN.test(id))return null;
 return {publishedAt,id};
}
function encodeContentCursor(row){return row.published_at+"|"+row.id;}
function decodeAdminContentCursor(value){
 if(typeof value!=="string"||value.length>160)return null;
 const separator=value.lastIndexOf("|");
 if(separator<1)return null;
 const updatedAt=value.slice(0,separator),id=value.slice(separator+1);
 if(updatedAt.length!==24||!Number.isFinite(Date.parse(updatedAt))||!REQUEST_ID_PATTERN.test(id))return null;
 return {updatedAt,id};
}
function encodeAdminContentCursor(row){return row.updated_at+"|"+row.id;}
function contentTags(row){
 try{
  const value=JSON.parse(row?.tags_json||"[]");
  return Array.isArray(value)?value.filter(item=>typeof item==="string").slice(0,10):[];
 }catch{return [];}
}
function contentDto(row,{includeBody=true}={}){
 const value={
  id:row.id,slug:row.slug,content_type:row.content_type,status:row.status,
  title:row.title,summary:row.summary,locale:row.locale,category:row.category,
  tags:contentTags(row),canonical_url:row.canonical_url||null,
  published_at:row.published_at||null,created_at:row.created_at,updated_at:row.updated_at,
  version:Number(row.version||1)
 };
 if(includeBody)value.body=row.body;
 return value;
}
function validateContentFields(value,current,env){
 const field=(name,fallback)=>Object.prototype.hasOwnProperty.call(value,name)?value[name]:fallback;
 const slug=field("slug",current?.slug);
 const contentType=field("content_type",current?.content_type);
 const title=field("title",current?.title);
 const summary=field("summary",current?.summary??"");
 const contentBody=field("body",current?.body);
 const locale=field("locale",current?.locale??"fa");
 const category=field("category",current?.category);
 const rawTags=field("tags",current?contentTags(current):[]);
 const canonicalInput=field("canonical_url",current?.canonical_url??null);
 if(typeof slug!=="string"||slug.length>100||!CONTENT_SLUG_PATTERN.test(slug)||slug.includes("--"))return{ok:false,code:"invalid_slug",message:"شناسهٔ یکتای محتوا معتبر نیست."};
 if(typeof contentType!=="string"||!CONTENT_TYPES.has(contentType))return{ok:false,code:"invalid_content_type",message:"نوع محتوا معتبر نیست."};
 if(typeof title!=="string"||title.trim().length<2||title.trim().length>160)return{ok:false,code:"invalid_title",message:"عنوان باید بین ۲ تا ۱۶۰ نویسه باشد."};
 if(typeof summary!=="string"||summary.length>600)return{ok:false,code:"invalid_summary",message:"خلاصه نمی‌تواند بیش از ۶۰۰ نویسه باشد."};
 if(typeof contentBody!=="string"||!contentBody.trim()||contentBody.length>9000)return{ok:false,code:"invalid_content_body",message:"متن محتوا باید بین ۱ تا ۹۰۰۰ نویسه باشد."};
 if(locale!=="fa"&&locale!=="en")return{ok:false,code:"invalid_locale",message:"زبان محتوا باید فارسی یا انگلیسی باشد."};
 if(typeof category!=="string"||!CONTENT_CATEGORY_PATTERN.test(category))return{ok:false,code:"invalid_content_category",message:"دسته‌بندی باید یک شناسهٔ لاتین معتبر باشد."};
 if(!Array.isArray(rawTags)||rawTags.length>10)return{ok:false,code:"invalid_content_tags",message:"حداکثر ۱۰ برچسب مجاز است."};
 const tags=[],seen=new Set();
 for(const raw of rawTags){
  if(typeof raw!=="string"||!raw.trim()||raw.trim().length>32||/[\u0000-\u001f\u007f]/.test(raw))return{ok:false,code:"invalid_content_tags",message:"هر برچسب باید حداکثر ۳۲ نویسهٔ معتبر داشته باشد."};
  const tag=raw.normalize("NFKC").trim().replace(/\s+/g," ");
  const key=norm(tag);
  if(!key||seen.has(key))continue;
  seen.add(key);tags.push(tag);
 }
 let canonicalUrl=null;
 if(canonicalInput!==null&&canonicalInput!==undefined&&canonicalInput!==""){
  if(typeof canonicalInput!=="string"||canonicalInput.length>2048)return{ok:false,code:"invalid_canonical_url",message:"نشانی canonical معتبر نیست."};
  try{
   const parsed=new URL(canonicalInput);
   if(parsed.protocol!=="https:"||!origins(env).has(parsed.origin)||parsed.username||parsed.password)return{ok:false,code:"invalid_canonical_url",message:"نشانی canonical باید HTTPS و متعلق به دامنهٔ رسمی سایت باشد."};
   canonicalUrl=parsed.href;
  }catch{return{ok:false,code:"invalid_canonical_url",message:"نشانی canonical معتبر نیست."};}
 }
 const normalizedBody=contentBody.replace(/\r\n?/g,"\n");
 const searchText=norm([title,summary,normalizedBody,category,...tags].join(" "));
 return{ok:true,data:{
  slug,content_type:contentType,title:title.trim(),summary:summary.trim(),body:normalizedBody,
  locale,category,tags,tags_json:JSON.stringify(tags),search_text:searchText,canonical_url:canonicalUrl
 }};
}
function contentTransitionAllowed(from,to){return Boolean(CONTENT_TRANSITIONS[from]?.has(to));}
async function publicContent(req,env,id,url,slug=null){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","مخزن محتوا در دسترس نیست.",id));
 if(!await limit(env.DB,"public-content",req,60))return json(req,env,id,429,fail("rate_limited","تعداد درخواست‌های محتوا زیاد شده است؛ کمی بعد دوباره تلاش کن.",id));
 if(slug){
  const row=await env.DB.prepare("SELECT id,slug,content_type,title,summary,body,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries WHERE slug=? AND status='published'").bind(slug).first();
  if(!row)return json(req,env,id,404,fail("content_not_found","محتوای منتشرشده پیدا نشد.",id));
  return json(req,env,id,200,{item:contentDto(row),request_id:id});
 }
 const rawLimit=url.searchParams.get("limit"),rawCursor=url.searchParams.get("cursor");
 const limitValue=rawLimit===null?20:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
 const type=url.searchParams.get("type"),category=url.searchParams.get("category"),query=(url.searchParams.get("q")||"").trim();
 const cursor=rawCursor===null?null:decodeContentCursor(rawCursor);
 if(!Number.isInteger(limitValue)||limitValue<1||limitValue>30||
    (type!==null&&!CONTENT_TYPES.has(type))||
    (category!==null&&!CONTENT_CATEGORY_PATTERN.test(category))||
    query.length>100||(query&&!norm(query))||(rawCursor!==null&&!cursor))
  return json(req,env,id,400,fail("invalid_content_query","پارامترهای جست‌وجوی محتوا معتبر نیستند.",id));
 const clauses=["status='published'"],parameters=[];
 if(type!==null){clauses.push("content_type=?");parameters.push(type);}
 if(category!==null){clauses.push("category=?");parameters.push(category);}
 if(query){clauses.push("instr(search_text,?)>0");parameters.push(norm(query));}
 if(cursor){clauses.push("(published_at<? OR (published_at=? AND id<?))");parameters.push(cursor.publishedAt,cursor.publishedAt,cursor.id);}
 const statement="SELECT id,slug,content_type,title,summary,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries WHERE "+clauses.join(" AND ")+" ORDER BY published_at DESC,id DESC LIMIT ?";
 const result=await env.DB.prepare(statement).bind(...parameters,limitValue+1).all();
 const rows=Array.isArray(result.results)?result.results:[],hasMore=rows.length>limitValue,items=rows.slice(0,limitValue),last=items[items.length-1];
 return json(req,env,id,200,{items:items.map(row=>contentDto(row,{includeBody:false})),count:items.length,has_more:hasMore,next_cursor:hasMore&&last?encodeContentCursor(last):null,request_id:id});
}
async function adminContent(req,env,id,identity,path){
 if(path==="/v1/admin/content-audit"&&req.method==="GET"){
  const url=new URL(req.url),rawLimit=url.searchParams.get("limit"),rawCursor=url.searchParams.get("cursor");
  const limitValue=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
  const cursor=rawCursor===null?null:decodeAdminAuditCursor(rawCursor);
  if(!Number.isInteger(limitValue)||limitValue<1||limitValue>50||(rawCursor!==null&&!cursor))
   return json(req,env,id,400,fail("invalid_content_audit_query","پارامترهای تاریخچه انتشار معتبر نیستند.",id));
  const sql="SELECT id,event_id,actor_email,action,target_type,target_id,from_status,to_status,revision_no,request_id,summary,created_at FROM admin_content_audit_events"+
   (cursor?" WHERE created_at<? OR (created_at=? AND id<?)":"")+
   " ORDER BY created_at DESC,id DESC LIMIT ?";
  const parameters=cursor?[cursor.createdAt,cursor.createdAt,cursor.id,limitValue+1]:[limitValue+1];
  const result=await env.DB.prepare(sql).bind(...parameters).all();
  const rows=Array.isArray(result.results)?result.results:[],hasMore=rows.length>limitValue,events=rows.slice(0,limitValue),last=events[events.length-1];
  return json(req,env,id,200,{events,count:events.length,has_more:hasMore,next_cursor:hasMore&&last?encodeAdminAuditCursor(last):null,request_id:id});
 }
 if(path==="/v1/admin/content"&&req.method==="GET"){
  const url=new URL(req.url),rawLimit=url.searchParams.get("limit"),rawCursor=url.searchParams.get("cursor");
  const limitValue=rawLimit===null?30:/^\d{1,2}$/.test(rawLimit)?Number(rawLimit):NaN;
  const status=url.searchParams.get("status"),type=url.searchParams.get("type"),category=url.searchParams.get("category"),query=(url.searchParams.get("q")||"").trim();
  const cursor=rawCursor===null?null:decodeAdminContentCursor(rawCursor);
  if(!Number.isInteger(limitValue)||limitValue<1||limitValue>50||
     (status!==null&&!CONTENT_STATUSES.has(status))||(type!==null&&!CONTENT_TYPES.has(type))||
     (category!==null&&!CONTENT_CATEGORY_PATTERN.test(category))||query.length>100||(query&&!norm(query))||
     (rawCursor!==null&&!cursor))
   return json(req,env,id,400,fail("invalid_admin_content_query","پارامترهای فهرست محتوای مدیریتی معتبر نیستند.",id));
  const clauses=[],parameters=[];
  if(status!==null){clauses.push("status=?");parameters.push(status);}
  if(type!==null){clauses.push("content_type=?");parameters.push(type);}
  if(category!==null){clauses.push("category=?");parameters.push(category);}
  if(query){clauses.push("instr(search_text,?)>0");parameters.push(norm(query));}
  if(cursor){clauses.push("(updated_at<? OR (updated_at=? AND id<?))");parameters.push(cursor.updatedAt,cursor.updatedAt,cursor.id);}
  const sql="SELECT id,slug,content_type,status,title,summary,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries"+
    (clauses.length?" WHERE "+clauses.join(" AND "):"")+" ORDER BY updated_at DESC,id DESC LIMIT ?";
  const result=await env.DB.prepare(sql).bind(...parameters,limitValue+1).all();
  const rows=Array.isArray(result.results)?result.results:[],hasMore=rows.length>limitValue,items=rows.slice(0,limitValue),last=items[items.length-1];
  return json(req,env,id,200,{items:items.map(row=>contentDto(row,{includeBody:false})),count:items.length,has_more:hasMore,next_cursor:hasMore&&last?encodeAdminContentCursor(last):null,request_id:id});
 }
 if(path==="/v1/admin/content"&&req.method==="POST"){
  const p=await body(req,32768);
  if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنهٔ محتوا نامعتبر یا بیش از حد بزرگ است.",id));
  const allowed=new Set(["slug","content_type","title","summary","body","locale","category","tags","canonical_url","status"]);
  if(Object.keys(p.value).some(key=>!allowed.has(key))||(p.value.status!==undefined&&p.value.status!=="draft"))
   return json(req,env,id,400,fail("invalid_content_create","محتوا در ابتدا فقط می‌تواند به‌صورت پیش‌نویس ثبت شود.",id));
  const validated=validateContentFields(p.value,null,env);
  if(!validated.ok)return json(req,env,id,400,fail(validated.code,validated.message,id));
  if(!await limit(env.DB,"admin-content-write",req,40))return json(req,env,id,429,fail("rate_limited","تعداد تغییرات محتوا زیاد شده است؛ کمی بعد دوباره تلاش کن.",id));
  const slugTaken=await env.DB.prepare("SELECT id FROM content_entries WHERE slug=?").bind(validated.data.slug).first();
  if(slugTaken)return json(req,env,id,409,fail("content_slug_conflict","این نشانی قبلاً برای محتوای دیگری ثبت شده است.",id));
  const itemId=crypto.randomUUID(),revisionId=crypto.randomUUID(),eventId=crypto.randomUUID(),now=new Date().toISOString(),data=validated.data;
  await env.DB.batch([
   env.DB.prepare("INSERT INTO content_entries (id,slug,content_type,status,title,summary,body,locale,category,tags_json,search_text,canonical_url,created_by,updated_by,created_at,updated_at,published_at,version) VALUES (?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,NULL,1)")
    .bind(itemId,data.slug,data.content_type,data.title,data.summary,data.body,data.locale,data.category,data.tags_json,data.search_text,data.canonical_url,identity.email,identity.email,now,now),
   env.DB.prepare("INSERT INTO content_revisions (revision_id,entry_id,revision_no,action,content_type,status,slug,title,summary,body,locale,category,tags_json,canonical_url,published_at,actor_email,request_id,created_at) VALUES (?,?,1,'created',?,'draft',?,?,?,?,?,?,?,?,NULL,?,?,?)")
    .bind(revisionId,itemId,data.content_type,data.slug,data.title,data.summary,data.body,data.locale,data.category,data.tags_json,data.canonical_url,identity.email,id,now),
   env.DB.prepare("INSERT INTO admin_content_audit_events (event_id,actor_email,action,target_type,target_id,from_status,to_status,revision_no,request_id,summary,created_at) VALUES (?,?, 'content.created','content_entry',?,NULL,'draft',1,?,?,?)")
    .bind(eventId,identity.email,itemId,id,"پیش‌نویس محتوای جدید ساخته شد.",now)
  ]);
  const row=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries WHERE id=?").bind(itemId).first();
  if(!row)return json(req,env,id,409,fail("content_conflict","شناسه یا نشانی این محتوا قبلاً استفاده شده است.",id));
  return json(req,env,id,201,{item:contentDto(row),request_id:id});
 }
 const revisionMatch=/^\/v1\/admin\/content\/([0-9a-f-]{36})\/revisions$/.exec(path);
 if(revisionMatch&&req.method==="GET"){
  const limitRaw=new URL(req.url).searchParams.get("limit"),cursorRaw=new URL(req.url).searchParams.get("cursor");
  const limitValue=limitRaw===null?20:/^\d{1,2}$/.test(limitRaw)?Number(limitRaw):NaN;
  const cursor=cursorRaw===null?null:/^\d{1,6}$/.test(cursorRaw)?Number(cursorRaw):NaN;
  if(!Number.isInteger(limitValue)||limitValue<1||limitValue>50||(cursorRaw!==null&&(!Number.isInteger(cursor)||cursor<1)))
   return json(req,env,id,400,fail("invalid_revision_query","پارامترهای تاریخچهٔ نسخه معتبر نیستند.",id));
  const exists=await env.DB.prepare("SELECT id FROM content_entries WHERE id=?").bind(revisionMatch[1]).first();
  if(!exists)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
  const result=await env.DB.prepare("SELECT revision_no,action,content_type,status,slug,title,summary,body,locale,category,tags_json,canonical_url,published_at,actor_email,request_id,created_at FROM content_revisions WHERE entry_id=?"+(cursor?" AND revision_no<?":"")+" ORDER BY revision_no DESC LIMIT ?")
   .bind(...(cursor?[revisionMatch[1],cursor,limitValue+1]:[revisionMatch[1],limitValue+1])).all();
  const rows=Array.isArray(result.results)?result.results:[],hasMore=rows.length>limitValue,revisions=rows.slice(0,limitValue).map(row=>({...row,tags:contentTags(row)})),last=revisions[revisions.length-1];
  return json(req,env,id,200,{revisions,count:revisions.length,has_more:hasMore,next_cursor:hasMore&&last?String(last.revision_no):null,request_id:id});
 }
 const detail=/^\/v1\/admin\/content\/([0-9a-f-]{36})$/.exec(path);
 if(detail&&req.method==="GET"){
  const row=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries WHERE id=?").bind(detail[1]).first();
  if(!row)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
  return json(req,env,id,200,{item:contentDto(row),request_id:id});
 }
 if(detail&&req.method==="PATCH"){
  const p=await body(req,32768);
  if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنهٔ تغییر محتوا نامعتبر یا بیش از حد بزرگ است.",id));
  const allowed=new Set(["expected_version","slug","content_type","title","summary","body","locale","category","tags","canonical_url","status","confirm_publish"]);
  if(Object.keys(p.value).some(key=>!allowed.has(key))||!Number.isSafeInteger(p.value.expected_version)||p.value.expected_version<1)
   return json(req,env,id,400,fail("invalid_content_update","نسخهٔ مورد انتظار یا فیلدهای تغییر نامعتبر هستند.",id));
  const current=await env.DB.prepare("SELECT * FROM content_entries WHERE id=?").bind(detail[1]).first();
  if(!current)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
  if(Number(current.version)!==p.value.expected_version)
   return json(req,env,id,409,{...fail("content_version_conflict","این محتوا در تب یا درخواست دیگری تغییر کرده است؛ نسخه را دوباره بارگذاری کن.",id),current_version:Number(current.version)});
  const validated=validateContentFields(p.value,current,env);
  if(!validated.ok)return json(req,env,id,400,fail(validated.code,validated.message,id));
  const nextStatus=Object.prototype.hasOwnProperty.call(p.value,"status")?p.value.status:current.status;
  if(!CONTENT_STATUSES.has(nextStatus)||!contentTransitionAllowed(current.status,nextStatus))
   return json(req,env,id,409,fail("invalid_content_transition","این تغییر وضعیت در گردش بازبینی مجاز نیست.",id));
  const data=validated.data,contentChanged=["slug","content_type","title","summary","body","locale","category","tags_json","canonical_url"].some(key=>{
   const previous=key==="tags_json"?current.tags_json:current[key];
   return previous!==data[key];
  });
  const statusChanged=nextStatus!==current.status;
  if(contentChanged&&current.status==="approved"&&nextStatus!=="review")return json(req,env,id,409,fail("content_reapproval_required","پس از ویرایش محتوای تأییدشده، باید دوباره وارد مرحلهٔ بازبینی شود.",id));
  if(!contentChanged&&!statusChanged)return json(req,env,id,200,{item:contentDto(current),changed:false,request_id:id});
  if((nextStatus==="published"&&current.status!=="published"||current.status==="published"&&contentChanged)&&p.value.confirm_publish!==true)
   return json(req,env,id,400,fail("publish_confirmation_required","برای انتشار یا به‌روزرسانی محتوای عمومی، تأیید صریح لازم است.",id));
  if(nextStatus==="published"&&current.status!=="approved"&&current.status!=="published")
   return json(req,env,id,409,fail("content_not_approved","محتوا باید ابتدا تأیید شود و سپس منتشر شود.",id));
  if(!await limit(env.DB,"admin-content-write",req,40))return json(req,env,id,429,fail("rate_limited","تعداد تغییرات محتوا زیاد شده است؛ کمی بعد دوباره تلاش کن.",id));
  const now=new Date().toISOString(),expected=p.value.expected_version,nextPublishedAt=nextStatus==="published"?(current.status==="published"?(current.published_at||now):now):(current.status==="published"&&nextStatus!=="archived"?null:current.published_at);
  const action=statusChanged?(nextStatus==="published"?"content.published":"content.status_changed"):"content.updated";
  const revisionAction=statusChanged?"status_changed":"updated";
  const summary=action==="content.published"?"محتوا منتشر شد.":statusChanged?"وضعیت محتوا تغییر کرد.":"نسخهٔ تازهٔ محتوا ثبت شد.";
  const revisionId=crypto.randomUUID(),eventId=crypto.randomUUID();
  const result=await env.DB.batch([
   env.DB.prepare("UPDATE content_entries SET slug=?,content_type=?,status=?,title=?,summary=?,body=?,locale=?,category=?,tags_json=?,search_text=?,canonical_url=?,updated_by=?,updated_at=?,published_at=?,version=version+1 WHERE id=? AND version=?")
    .bind(data.slug,data.content_type,nextStatus,data.title,data.summary,data.body,data.locale,data.category,data.tags_json,data.search_text,data.canonical_url,identity.email,now,nextPublishedAt,detail[1],expected),
   env.DB.prepare("INSERT INTO content_revisions (revision_id,entry_id,revision_no,action,content_type,status,slug,title,summary,body,locale,category,tags_json,canonical_url,published_at,actor_email,request_id,created_at) SELECT ?,id,version,?,content_type,status,slug,title,summary,body,locale,category,tags_json,canonical_url,published_at,?,?,? FROM content_entries WHERE id=? AND version=?+1 AND NOT EXISTS (SELECT 1 FROM content_revisions WHERE entry_id=? AND revision_no=version)")
    .bind(revisionId,revisionAction,identity.email,id,now,detail[1],expected,detail[1]),
   env.DB.prepare("INSERT INTO admin_content_audit_events (event_id,actor_email,action,target_type,target_id,from_status,to_status,revision_no,request_id,summary,created_at) SELECT ?,?,?, 'content_entry',id,?,?,version,?,?,? FROM content_entries WHERE id=? AND version=?+1 AND EXISTS (SELECT 1 FROM content_revisions WHERE entry_id=? AND revision_no=version AND request_id=?)")
    .bind(eventId,identity.email,action,current.status,nextStatus,id,summary,now,detail[1],expected,detail[1],id)
  ]);
  const revision=await env.DB.prepare("SELECT revision_id FROM content_revisions WHERE entry_id=? AND request_id=?").bind(detail[1],id).first();
  if(!revision)return json(req,env,id,409,fail("content_version_conflict","محتوا هم‌زمان با درخواست دیگری تغییر کرده است؛ دوباره بارگذاری کن.",id));
  const row=await env.DB.prepare("SELECT id,slug,content_type,status,title,summary,body,locale,category,tags_json,canonical_url,published_at,created_at,updated_at,version FROM content_entries WHERE id=?").bind(detail[1]).first();
  if(!row)return json(req,env,id,404,fail("content_not_found","محتوا پیدا نشد.",id));
  return json(req,env,id,200,{item:contentDto(row),changed:true,request_id:id});
 }
 return json(req,env,id,404,fail("not_found","مسیر مدیریت محتوا پیدا نشد.",id));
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

async function admin(req,env,id,path){const identity=await adminIdentity(req,env);if(!identity)return json(req,env,id,401,fail("admin_auth_required","دسترسی مدیریتی تأیید نشد.",id));if(!env.DB)return json(req,env,id,503,fail("database_unavailable","پایگاه داده در دسترس نیست.",id));const relayAdminResponse=await handleHubRelayAdmin(req,env,id,identity,path);if(relayAdminResponse)return relayAdminResponse;
const frasoAdminResponse=await adminFraso(req,env,id,identity,path);if(frasoAdminResponse)return frasoAdminResponse;
if(path==="/v1/admin/content"||path==="/v1/admin/content-audit"||path.startsWith("/v1/admin/content/"))return await adminContent(req,env,id,identity,path);
if(path==="/v1/admin/services"&&req.method==="GET"){
 let databaseStatus="unavailable";
 try{const result=await env.DB.prepare("SELECT 1 AS ok").first();if(result?.ok===1)databaseStatus="ready";}catch{}
 const schemaStatus=databaseStatus==="ready"?(await ready(env)?"ready":"migration_required"):"unavailable";
 const retentionDays=configuredSupportRetention(env);
 return json(req,env,id,200,{
  services:[
   {id:"database",label:"پایگاه داده D1",status:databaseStatus},
   {id:"schema",label:"طرح پایگاه داده",status:schemaStatus},
   {id:"workers_ai",label:"اتصال Workers AI",status:env.AI?"configured":"not_configured"},
   {id:"support_retention",label:"سیاست نگهداری پشتیبانی",status:retentionDays!==null?"configured":"not_configured",retention_days:retentionDays}
  ],
  request_id:id
 });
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
if(path==="/v1/admin/analytics/daily"&&req.method==="GET"){
 const url=new URL(req.url),rawDays=url.searchParams.get("days");
 const days=rawDays===null?30:/^\d{1,2}$/.test(rawDays)?Number(rawDays):NaN;
 if(!Number.isInteger(days)||days<1||days>90)
  return json(req,env,id,400,fail("invalid_analytics_query","بازهٔ آمار باید بین ۱ تا ۹۰ روز باشد.",id));
 const result=await env.DB.prepare("SELECT event_date,event_type,route_key,event_count FROM privacy_safe_analytics_daily WHERE event_date>=date('now',?) ORDER BY event_date DESC,event_type ASC,route_key ASC LIMIT 6750")
  .bind("-"+String(days-1)+" days").all();
 const items=Array.isArray(result.results)?result.results.map(row=>({
  event_date:row.event_date,event_type:row.event_type,route:row.route_key,event_count:Number(row.event_count||0)
 })): [];
 return json(req,env,id,200,{
  days,items,count:items.length,
  total_events:items.reduce((total,item)=>total+item.event_count,0),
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
  const page=`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>مرکز مدیریت مالک | MR_SIAVASH_AI</title><style nonce="${nonce}">
  *{box-sizing:border-box}body{margin:0;background:#0b100e;color:#e8f2eb;font:14px Tahoma,Arial,sans-serif}main{max-width:1180px;margin:auto;padding:28px 18px}.top{display:flex;justify-content:space-between;gap:16px;align-items:center;border-bottom:1px solid #26352b;padding-bottom:18px}.brand{color:#a4e8b4;font-weight:bold;letter-spacing:1px}.muted{color:#9aa99e;font-size:12px}.intro{padding:28px 0}.intro h1{font-size:clamp(28px,5vw,44px);margin:8px 0}.intro h1 span{color:#8fdda3}.layout{display:grid;grid-template-columns:minmax(250px,.8fr) minmax(0,1.8fr);gap:14px}.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-top:12px}.stat{display:grid;gap:5px;padding:12px;border:1px solid #26352b;border-radius:10px;background:#0b120d}.stat strong{font-size:22px;color:#a4e8b4}.audit-list{display:grid;gap:8px;margin-top:12px}.panel{border:1px solid #26352b;border-radius:14px;background:#111a14;padding:15px;min-width:0}.head{display:flex;justify-content:space-between;align-items:center;gap:10px}.items{display:grid;gap:7px;margin-top:12px}.ticket{display:grid;gap:5px;text-align:right;padding:11px;border:1px solid #26352b;border-radius:9px;background:#0b120d;color:#e8f2eb;cursor:pointer}.ticket small{color:#9aa99e}.button,input,select,textarea{border:1px solid #315d40;border-radius:8px;background:#14231a;color:#e8f2eb;padding:9px;font:inherit}.button{cursor:pointer}#ticketSearch{width:100%;margin-top:8px}#loadMore{width:100%;margin-top:8px}#loadOlderMessages,#loadOlderStatusHistory{width:100%;margin-top:8px}.messages{display:grid;gap:9px;max-height:480px;overflow:auto;padding:15px 0}.status-history{display:grid;gap:7px;margin:14px 0;padding:12px;border:1px solid #26352b;border-radius:10px;background:#0b120d}.status-history-item{display:grid;gap:3px;padding:7px 0;border-bottom:1px solid #26352b}.status-history-item:last-child{border-bottom:0}.status-history-item small{color:#9aa99e}.message{padding:11px;border:1px solid #26352b;border-radius:9px;background:#0b120d;white-space:pre-wrap;line-height:1.8;overflow-wrap:anywhere}.message.admin{border-color:#477d55;background:#14251a}.message small{display:block;color:#9fdfae;margin-bottom:5px}.form{display:grid;gap:9px}.form textarea{width:100%;min-height:95px;resize:vertical}.empty{padding:30px;text-align:center;color:#9aa99e}.error{color:#f0b2a7;font-size:12px;white-space:pre-wrap}.content-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:14px;margin:14px 0}
.content-form{display:grid;gap:9px;min-width:0}
.content-form label{display:grid;gap:5px;color:#c7d9ca;font-size:12px}
.content-form input,.content-form select,.content-form textarea{width:100%;min-width:0}
.content-form textarea{min-height:170px;resize:vertical;line-height:1.8}
.content-form .content-meta-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.content-actions{display:flex;flex-wrap:wrap;gap:8px}
.content-filter-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}
.content-entry{display:grid;gap:4px;text-align:right;padding:10px;border:1px solid #26352b;border-radius:9px;background:#0b120d;color:#e8f2eb;cursor:pointer;min-width:0}
.content-entry[aria-pressed="true"]{border-color:#8fdda3;background:#102017}
.content-entry small,.content-meta{color:#9aa99e;font-size:11px}
.content-secondary{display:grid;gap:7px;margin-top:14px;padding-top:12px;border-top:1px solid #26352b}
.content-secondary-list{display:grid;gap:6px;max-height:250px;overflow:auto}
.content-secondary-item{padding:8px;border:1px solid #26352b;border-radius:8px;background:#0b120d;overflow-wrap:anywhere}
.content-secondary-item small{display:block;color:#9aa99e;margin-top:4px}
#contentError{min-height:1.5em;color:#f0b2a7;font-size:12px;white-space:pre-wrap}
#contentStatus{min-height:1.5em}
#frasoText{width:100%;min-height:140px;resize:vertical;line-height:1.9}#frasoDraftStatus{min-height:1.7em}#frasoCharacterCount{font-size:11px;color:#9aa99e}
@media(max-width:760px){.layout,.content-layout{grid-template-columns:1fr}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.items{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){.items{grid-template-columns:1fr}.top{align-items:flex-start;flex-direction:column}}
  </style></head><body><main><header class="top"><span class="brand">MR_SIAVASH_AI / SUPPORT CONSOLE</span><span class="muted">مدیر احراز هویت‌شده</span></header><section class="intro"><div class="muted">CUSTOMER CARE / PRIVATE INBOX</div><h1>مدیریت <span>درخواست‌های پشتیبانی</span></h1><p class="muted">مشاهده پیام‌ها، پاسخ‌گویی و مدیریت وضعیت درخواست‌ها</p></section><section class="panel" id="adminOverview" aria-labelledby="overviewHeading"><div class="head"><strong id="overviewHeading">نمای کلی سامانه</strong><span class="muted" id="dashboardStatus">در حال دریافت آمار...</span></div><div class="stats" id="dashboardStats"><article class="stat"><span class="muted">کل درخواست‌ها</span><strong>—</strong></article><article class="stat"><span class="muted">باز</span><strong>—</strong></article><article class="stat"><span class="muted">در حال بررسی</span><strong>—</strong></article><article class="stat"><span class="muted">منتظر کاربر</span><strong>—</strong></article><article class="stat"><span class="muted">بسته‌شده</span><strong>—</strong></article></div></section><section class="panel" id="adminServicesPanel" aria-labelledby="servicesHeading">
 <div class="head"><strong id="servicesHeading">وضعیت سرویس‌ها و هوش مصنوعی</strong><div><span class="muted" id="servicesStatus" role="status" aria-live="polite">در حال بررسی...</span> <button class="button" id="refreshServices" type="button">بروزرسانی</button></div></div>
 <div class="stats" id="serviceStatusList"><article class="stat"><span class="muted">پایگاه داده D1</span><strong>—</strong></article><article class="stat"><span class="muted">طرح پایگاه داده</span><strong>—</strong></article><article class="stat"><span class="muted">اتصال Workers AI</span><strong>—</strong></article><article class="stat"><span class="muted">نگهداری پشتیبانی</span><strong>—</strong></article></div>
 <p class="muted">این نما فقط وضعیت اتصال و پیکربندی را گزارش می‌کند؛ هیچ مقدار Secret یا کلید دسترسی نمایش داده نمی‌شود.</p>
</section>
<section class="panel" id="frasoPanel" aria-labelledby="frasoHeading">
 <div class="head"><strong id="frasoHeading">استودیوی انتشار فراسو</strong><span class="muted" id="frasoBridgeStatus" role="status" aria-live="polite">در حال بررسی پل امن...</span></div>
 <p class="muted">این بخش فقط از مسیر سروربه‌سرورِ احراز‌شده به EL_AI وصل می‌شود. کلید اتصال در Worker نگهداری می‌شود و هر پیش‌نویس برای تأیید نهایی به گفت‌وگوی خصوصی تلگرام فرستاده خواهد شد.</p>
 <form id="frasoEditor" class="content-form">
  <label for="frasoText">متن پست فراسو<textarea id="frasoText" maxlength="3800" required placeholder="متن پست را اینجا بنویس..."></textarea></label>
  <div class="head"><span id="frasoCharacterCount">۰ / ۳۸۰۰</span><span class="muted">انتشار مستقیم از سایت غیرفعال است.</span></div>
  <div class="content-actions"><button class="button" type="submit" id="frasoSubmit" disabled>ساخت پیش‌نویس و ارسال برای تأیید</button><a class="button" href="https://t.me/MR_SIAVASH_EL_AI_BOT" target="_blank" rel="noopener noreferrer">بازکردن گفت‌وگوی ربات</a></div>
 </form>
 <div class="content-secondary"><strong>وضعیت آخرین پیش‌نویس</strong><div id="frasoDraftStatus" class="content-secondary-list" aria-live="polite"><p class="muted">هنوز پیش‌نویسی از این پنل ساخته نشده است.</p></div><div class="content-actions"><button class="button" id="frasoRefreshStatus" type="button" disabled>به‌روزرسانی وضعیت</button></div></div>
 <p class="muted">برای جلوگیری از انتشار تکراری، در صورت قطع ارتباط یا نامشخص‌بودن نتیجه، پیش از ارسال دوباره ابتدا پیام خصوصی ربات و وضعیت پیش‌نویس را بررسی کن.</p>
</section>
<section class="panel" id="analyticsPanel" aria-labelledby="analyticsHeading">
 <div class="head">
  <strong id="analyticsHeading">آمار ناشناس و تجمیعی سایت</strong>
  <div><label class="muted" for="analyticsDays">بازه</label> <select id="analyticsDays" aria-label="بازه آمار"><option value="7">۷ روز</option><option value="30" selected>۳۰ روز</option><option value="90">۹۰ روز</option></select> <button class="button" id="refreshAnalytics" type="button">بروزرسانی</button></div>
 </div>
 <div class="stats" id="analyticsStats"><article class="stat"><span class="muted">رویدادها</span><strong>—</strong></article><article class="stat"><span class="muted">روزهای فعال</span><strong>—</strong></article><article class="stat"><span class="muted">مسیرهای فعال</span><strong>—</strong></article></div>
 <div class="items" id="analyticsEvents" aria-live="polite"></div>
 <p class="muted" id="analyticsStatus" role="status">فقط داده‌های تجمیعیِ ارسال‌شده با رضایت اختیاری نمایش داده می‌شوند. شناسه کاربر یا دستگاه در این گزارش وجود ندارد.</p>
</section>
<section class="panel" id="contentAdminPanel" aria-labelledby="contentHeading">
<div class="head"><strong id="contentHeading">مدیریت و انتشار محتوا</strong><span class="muted" id="contentStatus" role="status" aria-live="polite">در حال دریافت...</span></div>
<div class="content-layout">
<section>
<form id="contentEditor" class="content-form">
<input id="contentEntryId" type="hidden">
<input id="contentVersion" type="hidden">
<label for="contentTitle">عنوان محتوا<input id="contentTitle" maxlength="160" required></label>
<div class="content-meta-fields">
<label for="contentSlug">شناسه عمومی (slug)<input id="contentSlug" maxlength="100" pattern="[a-z0-9][a-z0-9-]{1,98}[a-z0-9]" required></label>
<label for="contentType">نوع محتوا<select id="contentType"><option value="article">مقاله</option><option value="lesson">درس</option><option value="research-note">یادداشت پژوهشی</option><option value="project-showcase">معرفی پروژه</option><option value="tool-guide">راهنمای ابزار</option></select></label>
<label for="contentLocale">زبان<select id="contentLocale"><option value="fa">فارسی</option><option value="en">English</option></select></label>
<label for="contentCategory">دسته‌بندی (شناسه لاتین)<input id="contentCategory" maxlength="40" pattern="[a-z0-9][a-z0-9-]{0,38}[a-z0-9]" required></label>
</div>
<label for="contentSummary">خلاصه<textarea id="contentSummary" maxlength="600" rows="2"></textarea></label>
<label for="contentBody">متن محتوا<textarea id="contentBody" maxlength="9000" required></textarea></label>
<label for="contentTags">برچسب‌ها (با ویرگول جدا کن)<input id="contentTags" maxlength="360" placeholder="پایتون، آموزش، برنامه‌نویسی"></label>
<label for="contentCanonical">Canonical URL (اختیاری)<input id="contentCanonical" type="url" maxlength="2048" placeholder="https://..."></label>
<div class="content-meta-fields">
<label for="contentWorkflowStatus">وضعیت گردش کار<select id="contentWorkflowStatus"><option value="draft">پیش‌نویس</option><option value="review">در انتظار بازبینی</option><option value="approved">تأییدشده</option><option value="published">منتشرشده</option><option value="archived">بایگانی‌شده</option></select></label>
<label>نسخه فعلی<input id="contentVersionLabel" value="—" readonly></label>
</div>
<div class="content-actions"><button class="button" type="submit" id="contentSave">ذخیره محتوا</button><button class="button" type="button" id="contentNew">پیش‌نویس جدید</button></div>
<p id="contentError" role="alert"></p>
</form>
<div class="content-secondary"><strong>تاریخچه نسخه‌ها</strong><div id="contentRevisions" class="content-secondary-list"><p class="muted">برای مشاهده نسخه‌ها، یک محتوا را انتخاب کن.</p></div></div>
</section>
<section>
<label for="contentSearch" class="muted">جست‌وجوی محتوای مدیریتی</label>
<input id="contentSearch" type="search" maxlength="100" placeholder="عنوان، خلاصه یا متن محتوا">
<div class="content-filter-row">
<select id="contentFilterStatus" aria-label="فیلتر وضعیت"><option value="">همه وضعیت‌ها</option><option value="draft">پیش‌نویس</option><option value="review">بازبینی</option><option value="approved">تأییدشده</option><option value="published">منتشرشده</option><option value="archived">بایگانی‌شده</option></select>
<select id="contentFilterType" aria-label="فیلتر نوع"><option value="">همه انواع</option><option value="article">مقاله</option><option value="lesson">درس</option><option value="research-note">یادداشت پژوهشی</option><option value="project-showcase">پروژه</option><option value="tool-guide">راهنمای ابزار</option></select>
</div>
<div id="contentItems" class="items" aria-live="polite"></div>
<button class="button" id="contentLoadMore" type="button" hidden>محتوای قدیمی‌تر</button>
<div class="content-secondary"><strong>Audit انتشار محتوا</strong><span class="muted" id="contentAuditStatus">در حال دریافت...</span><div id="contentAuditEvents" class="content-secondary-list" aria-live="polite"></div><button class="button" id="contentAuditMore" type="button" hidden>رویدادهای قدیمی‌تر</button></div>
</section>
</div>
</section><section class="panel" id="auditPanel" aria-labelledby="auditHeading"><div class="head"><strong id="auditHeading">گزارش رویدادهای مدیریتی</strong><span class="muted" id="auditStatus">در حال دریافت...</span></div><div class="audit-list" id="auditEvents" aria-live="polite"></div><button class="button" id="loadMoreAudit" type="button" hidden>بارگذاری رویدادهای قدیمی‌تر</button></section><section class="layout"><aside class="panel"><div class="head"><strong>درخواست‌ها</strong><button class="button" id="refresh">بروزرسانی</button></div><p class="muted" id="status">در حال دریافت...</p><select id="filter" aria-label="فیلتر وضعیت"><option value="">همه وضعیت‌ها</option><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر کاربر</option><option value="resolved">بسته‌شده</option></select><input id="ticketSearch" type="search" maxlength="100" placeholder="جست‌وجو در کد، موضوع، ایمیل یا متن پیام" aria-label="جست‌وجوی درخواست"><div class="items" id="tickets"></div><button class="button" id="loadMore" type="button" hidden>بارگذاری درخواست‌های قدیمی‌تر</button></aside><section class="panel"><div id="empty" class="empty">برای مشاهده گفتگو، یک درخواست را انتخاب کن.</div><div id="detail" hidden><div class="head"><div><small class="muted" id="code"></small><h2 id="subject"></h2><p class="muted" id="meta"></p></div><select id="ticketStatus" aria-label="وضعیت درخواست"><option value="open">باز</option><option value="in_progress">در حال بررسی</option><option value="waiting_user">منتظر کاربر</option><option value="resolved">بسته‌شده</option></select></div><div class="status-history" id="statusHistory" aria-label="تاریخچه تغییر وضعیت"></div><button class="button" id="loadOlderStatusHistory" type="button" hidden>بارگذاری تغییر وضعیت‌های قدیمی‌تر</button><button class="button" id="loadOlderMessages" type="button" hidden>بارگذاری پیام‌های قدیمی‌تر</button><div class="messages" id="messages"></div><form class="form" id="reply"><label for="replyText">پاسخ شما</label><textarea id="replyText" maxlength="4000" required></textarea><button class="button" type="submit">ارسال پاسخ</button></form></div><p class="error" id="error" role="status" aria-live="polite"></p></section></section><section class="panel" id="retentionPanel"><div class="head"><strong>سابقه پاک‌سازی نگهداری</strong><span class="muted" id="retentionStatus">در حال دریافت...</span></div><div class="items" id="retentionRuns"></div><button class="button" id="loadMoreRetention" type="button" hidden>بارگذاری اجراهای قدیمی‌تر</button></section></main><script nonce="${nonce}">
  const $=s=>document.querySelector(s);
let selected=null,nextCursor=null,loading=false,reloadRequested=false,searchTimer=null,messageCursor=null,messageLoading=false,statusCursor=null,statusLoading=false;
const labels={open:"باز",in_progress:"در حال بررسی",waiting_user:"منتظر کاربر",resolved:"بسته‌شده"};
async function api(path,options={}){const r=await fetch(path,{...options,credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})}});let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error?.message||"درخواست ناموفق بود");return d}
let frasoDraftId=null,frasoBridgeReady=false;
const frasoStateLabels={pending:"پیش‌نویس در انتظار تأیید در تلگرام است.",sending:"تأیید ثبت شده و ارسال در جریان است.",sent:"پست منتشر شده است.",failed:"ارسال انجام نشد؛ وضعیت خطا را در گفت‌وگوی ربات بررسی کن.",cancelled:"پیش‌نویس لغو شده است.",delivery_unknown:"نتیجه ارسال قطعی نیست؛ کانال را بررسی کن و دوباره ارسال نکن."};
function renderFrasoStatus(data){
 const root=$("#frasoDraftStatus");root.replaceChildren();
 const label=frasoStateLabels[data.status]||"وضعیت پیش‌نویس مشخص نیست.";
 root.append(el("p","",label));
 const details=[];
 if(Number.isSafeInteger(data.telegramMessageId)&&data.telegramMessageId>0)details.push("شناسه پیام: "+data.telegramMessageId);
 if(Number.isSafeInteger(data.expiresAt)&&data.status==="pending")details.push("اعتبار تا: "+new Date(data.expiresAt*1000).toLocaleString("fa-IR"));
 if(Number.isSafeInteger(data.publishedAt))details.push("زمان انتشار: "+new Date(data.publishedAt*1000).toLocaleString("fa-IR"));
 if(details.length)root.append(el("small","muted",details.join(" · ")));
}
async function loadFrasoBridgeStatus(){
 try{
  const data=await api("/v1/admin/fraso/status");
  frasoBridgeReady=data.bridge_configured===true;
  $("#frasoSubmit").disabled=!frasoBridgeReady;
  $("#frasoBridgeStatus").textContent=frasoBridgeReady?"پل سروربه‌سرور پیکربندی شده است.":"پل سروربه‌سرور هنوز فعال نشده است.";
  if(!frasoBridgeReady)$("#frasoDraftStatus").replaceChildren(el("p","muted","پس از تنظیم Secret اختصاصی روی دو Worker، این بخش فعال می‌شود."));
 }catch(error){
  frasoBridgeReady=false;$("#frasoSubmit").disabled=true;
  $("#frasoBridgeStatus").textContent=error.message||"وضعیت پل قابل بررسی نیست؛ اتصال را دوباره بررسی کن.";
 }
}
async function refreshFrasoDraftStatus(){
 if(!frasoDraftId)return;
 const data=await api("/v1/admin/fraso/drafts/"+encodeURIComponent(frasoDraftId));
 renderFrasoStatus(data);
}
$("#frasoText").addEventListener("input",event=>{$("#frasoCharacterCount").textContent=event.target.value.length.toLocaleString("fa-IR")+" / ۳۸۰۰";});
$("#frasoEditor").addEventListener("submit",async event=>{
 event.preventDefault();const input=$("#frasoText"),postText=input.value.trim(),button=$("#frasoSubmit");
 if(!postText||!frasoBridgeReady||button.disabled)return;
 button.disabled=true;$("#frasoBridgeStatus").textContent="در حال ساخت پیش‌نویس در EL_AI...";
 try{
  const created=await api("/v1/admin/fraso/drafts",{method:"POST",body:JSON.stringify({text:postText})});
  frasoDraftId=created.post_id;$("#frasoRefreshStatus").disabled=false;input.value="";$("#frasoCharacterCount").textContent="۰ / ۳۸۰۰";
  $("#frasoDraftStatus").replaceChildren(el("p","", "پیش‌نویس ساخته شد؛ پیام تأیید را در گفت‌وگوی خصوصی تلگرام بررسی کن."));
  try{await refreshFrasoDraftStatus();}catch(error){}
  $("#frasoBridgeStatus").textContent="پیش‌نویس به EL_AI تحویل شد؛ انتشار هنوز نیازمند تأیید تلگرامی است.";
 }catch(error){
  $("#frasoBridgeStatus").textContent=error.message||"ساخت پیش‌نویس ناموفق بود.";
  $("#frasoDraftStatus").replaceChildren(el("p","error","اگر نتیجه درخواست نامشخص است، پیش از تلاش مجدد پیام خصوصی ربات را بررسی کن تا پیش‌نویس تکراری ساخته نشود."));
 }finally{button.disabled=!frasoBridgeReady;}
});
$("#frasoRefreshStatus").addEventListener("click",async()=>{
 const button=$("#frasoRefreshStatus");button.disabled=true;
 try{await refreshFrasoDraftStatus();$("#frasoBridgeStatus").textContent="وضعیت پیش‌نویس به‌روز شد.";}
 catch(error){$("#frasoBridgeStatus").textContent="دریافت وضعیت پیش‌نویس ناموفق بود.";}
 finally{button.disabled=!frasoDraftId;}
});
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
const auditActionLabels={"support.ticket.reply":"پاسخ پشتیبانی ثبت شد","support.ticket.status_changed":"وضعیت درخواست تغییر کرد"};
async function loadServices(){
 const root=$("#serviceStatusList");
 const labels={ready:"آماده",unavailable:"در دسترس نیست",migration_required:"نیازمند مهاجرت",configured:"پیکربندی شده",not_configured:"پیکربندی نشده"};
 try{
  const data=await api("/v1/admin/services");
  root.replaceChildren();
  for(const service of data.services){
   const item=el("article","stat");
   const label=el("span","muted",service.label);
   const value=el("strong","",labels[service.status]||"نامشخص");
   item.append(label,value);
   if(service.id==="support_retention"&&service.retention_days!==null)item.append(el("small","muted",Number(service.retention_days).toLocaleString("fa-IR")+" روز"));
   root.append(item);
  }
  $("#servicesStatus").textContent="وضعیت در "+new Date().toLocaleTimeString("fa-IR")+" بررسی شد";
 }catch(error){$("#servicesStatus").textContent="وضعیت سرویس‌ها در دسترس نیست";}
}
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
async function loadAnalytics(){
 const days=Number($("#analyticsDays").value||30);
 const root=$("#analyticsEvents"),stats=$("#analyticsStats");
 try{
  const data=await api("/v1/admin/analytics/daily?days="+encodeURIComponent(String(days)));
  const items=Array.isArray(data.items)?data.items:[];
  const activeDays=new Set(items.map(item=>item.event_date)).size;
  const activeRoutes=new Set(items.map(item=>item.route)).size;
  stats.replaceChildren();
  for(const [label,value] of [["رویدادهای ثبت‌شده",data.total_events],["روزهای دارای رویداد",activeDays],["مسیرهای فعال",activeRoutes]]){
   const card=el("article","stat");
   card.append(el("span","muted",label),el("strong","",Number(value||0).toLocaleString("fa-IR")));
   stats.append(card);
  }
  root.replaceChildren();
  const eventLabels={page_view:"بازدید صفحه",tool_open:"بازکردن ابزار",content_open:"مشاهده محتوا",assistant_open:"بازکردن دستیار",support_open:"بازکردن پشتیبانی"};
  const routeLabels={home:"خانه",identity:"هویت دیجیتال",learn:"آموزش",projects:"پروژه‌ها",knowledge:"دانش‌نامه",research:"پژوهش",academy:"آکادمی",python:"پایتون",tools:"ابزارها",json_workbench:"ابزار JSON",content:"محتوا",studio:"استودیو",subtitle_studio:"زیرنویس",contact:"ارتباط",privacy:"حریم خصوصی"};
  for(const item of items.slice(0,100)){
   const row=el("article","content-secondary-item");
   row.append(el("strong","",(eventLabels[item.event_type]||"رویداد")+" · "+(routeLabels[item.route]||"مسیر عمومی")),el("small","",Number(item.event_count||0).toLocaleString("fa-IR")+" رویداد · "+item.event_date));
   root.append(row);
  }
  if(!items.length)root.append(el("p","muted","در این بازه هنوز رویداد رضایت‌محور ثبت نشده است."));
  $("#analyticsStatus").textContent=(items.length>100?"نمایش ۱۰۰ گروه اول از ":"")+Number(data.count||0)+" گروه تجمیعی در بازهٔ "+days+" روزه · بدون شناسه کاربر یا دستگاه";
 }catch(error){
  root.replaceChildren(el("p","error","گزارش آمار در دسترس نیست."));
  $("#analyticsStatus").textContent="آمار ناشناس در دسترس نیست.";
 }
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
const contentStatusLabels={draft:"پیش‌نویس",review:"در انتظار بازبینی",approved:"تأییدشده",published:"منتشرشده",archived:"بایگانی‌شده"};
const contentTypeLabels={article:"مقاله",lesson:"درس", "research-note":"یادداشت پژوهشی","project-showcase":"معرفی پروژه","tool-guide":"راهنمای ابزار"};
let contentCursor=null,contentLoading=false,contentSearchTimer=null,contentAuditCursor=null,currentContentId=null,currentContentStatus=null,contentSnapshot=null;
function contentFormData(){
 return {
  slug:$("#contentSlug").value.trim(),
  content_type:$("#contentType").value,
  title:$("#contentTitle").value.trim(),
  summary:$("#contentSummary").value.trim(),
  body:$("#contentBody").value,
  locale:$("#contentLocale").value,
  category:$("#contentCategory").value.trim(),
  tags:$("#contentTags").value.split(/[،,;؛]/).map(value=>value.trim()).filter(Boolean),
  canonical_url:$("#contentCanonical").value.trim()||null
 };
}
function resetContentEditor(){
 currentContentId=null;currentContentStatus=null;contentSnapshot=null;
 $("#contentEditor").reset();
 $("#contentEntryId").value="";
 $("#contentVersion").value="";
 $("#contentVersionLabel").value="—";
 $("#contentWorkflowStatus").value="draft";
 $("#contentRevisions").replaceChildren(el("p","muted","برای مشاهده نسخه‌ها، یک محتوا را انتخاب کن."));
 $("#contentError").textContent="";
 $("#contentStatus").textContent="پیش‌نویس جدید";
}
function renderContentEntry(item,root){
 const button=el("button","content-entry");
 button.type="button";
 button.setAttribute("aria-pressed",String(item.id===currentContentId));
 button.append(
  el("strong","",item.title),
  el("small","",(contentStatusLabels[item.status]||item.status)+" · "+(contentTypeLabels[item.content_type]||item.content_type)),
  el("small","",item.slug+" · نسخه "+Number(item.version||1).toLocaleString("fa-IR"))
 );
 button.addEventListener("click",()=>openContent(item.id).catch(error=>$("#contentError").textContent=error.message));
 root.append(button);
}
async function loadContent({append=false}={}){
 if(contentLoading)return;
 contentLoading=true;
 const root=$("#contentItems");
 try{
  if(!append){contentCursor=null;root.replaceChildren();$("#contentLoadMore").hidden=true;}
  const params=new URLSearchParams({limit:"20"});
  const q=$("#contentSearch").value.trim(),status=$("#contentFilterStatus").value,type=$("#contentFilterType").value;
  if(q)params.set("q",q);
  if(status)params.set("status",status);
  if(type)params.set("type",type);
  if(append&&contentCursor)params.set("cursor",contentCursor);
  const data=await api("/v1/admin/content?"+params.toString());
  for(const item of data.items)renderContentEntry(item,root);
  contentCursor=data.next_cursor||null;
  $("#contentLoadMore").hidden=!data.has_more;
  $("#contentStatus").textContent=data.count+" محتوا در این صفحه"+(data.has_more?" · موارد بیشتری موجود است":"");
  if(!data.items.length&&!append)root.append(el("p","empty","محتوایی با این فیلتر پیدا نشد."));
 }catch(error){
  $("#contentStatus").textContent="فهرست محتوا در دسترس نیست";
  $("#contentError").textContent=error.message;
 }finally{contentLoading=false;}
}
async function openContent(id){
 const data=await api("/v1/admin/content/"+encodeURIComponent(id));
 const item=data.item;
 currentContentId=item.id;currentContentStatus=item.status;contentSnapshot={...item};
 $("#contentEntryId").value=item.id;
 $("#contentVersion").value=String(item.version);
 $("#contentVersionLabel").value=String(item.version);
 $("#contentSlug").value=item.slug;
 $("#contentType").value=item.content_type;
 $("#contentTitle").value=item.title;
 $("#contentSummary").value=item.summary;
 $("#contentBody").value=item.body;
 $("#contentLocale").value=item.locale;
 $("#contentCategory").value=item.category;
 $("#contentTags").value=(item.tags||[]).join("، ");
 $("#contentCanonical").value=item.canonical_url||"";
 $("#contentWorkflowStatus").value=item.status;
 $("#contentError").textContent="";
 $("#contentStatus").textContent=(contentStatusLabels[item.status]||item.status)+" · "+item.slug;
 await Promise.all([loadContentRevisions(item.id),loadContent()]);
}
async function loadContentRevisions(id){
 const root=$("#contentRevisions");
 root.replaceChildren();
 try{
  const data=await api("/v1/admin/content/"+encodeURIComponent(id)+"/revisions?limit=20");
  for(const revision of data.revisions){
   const item=el("article","content-secondary-item");
   item.append(
    el("strong","", "نسخه "+Number(revision.revision_no).toLocaleString("fa-IR")+" · "+(contentStatusLabels[revision.status]||revision.status)),
    el("small","",revision.action+" · "+revision.actor_email+" · "+new Date(revision.created_at).toLocaleString("fa-IR")),
    el("p","",revision.title+" — "+revision.summary)
   );
   root.append(item);
  }
  if(!data.revisions.length)root.append(el("p","muted","هنوز نسخه‌ای ثبت نشده است."));
 }catch(error){root.append(el("p","error",error.message));}
}
async function loadContentAudit({append=false}={}){
 const root=$("#contentAuditEvents");
 try{
  if(!append){contentAuditCursor=null;root.replaceChildren();$("#contentAuditMore").hidden=true;}
  const params=new URLSearchParams({limit:"20"});
  if(append&&contentAuditCursor)params.set("cursor",contentAuditCursor);
  const data=await api("/v1/admin/content-audit?"+params.toString());
  for(const event of data.events){
   const item=el("article","content-secondary-item");
   const transition=event.from_status?(contentStatusLabels[event.from_status]||event.from_status)+" ← ":"";
   item.append(
    el("strong","",event.summary),
    el("small","",event.actor_email+" · "+transition+(contentStatusLabels[event.to_status]||event.to_status)+" · نسخه "+event.revision_no),
    el("small","",new Date(event.created_at).toLocaleString("fa-IR"))
   );
   root.append(item);
  }
  contentAuditCursor=data.next_cursor||null;
  $("#contentAuditMore").hidden=!data.has_more;
  $("#contentAuditStatus").textContent=data.count+" رویداد در این صفحه"+(data.has_more?" · موارد قدیمی‌تر موجود است":"");
  if(!data.events.length&&!append)root.append(el("p","muted","هنوز رویداد انتشار ثبت نشده است."));
 }catch(error){$("#contentAuditStatus").textContent="Audit محتوا در دسترس نیست";root.append(el("p","error",error.message));}
}
async function saveContent(event){
 event.preventDefault();
 if($("#contentSave").disabled)return;
 $("#contentSave").disabled=true;$("#contentError").textContent="";
 try{
  const data=contentFormData(),entryId=currentContentId;
  if(!entryId){
   const result=await api("/v1/admin/content",{method:"POST",body:JSON.stringify(data)});
   await openContent(result.item.id);
   $("#contentStatus").textContent="پیش‌نویس با موفقیت ایجاد شد.";
  }else{
   data.expected_version=Number($("#contentVersion").value);
   let nextStatus=$("#contentWorkflowStatus").value;
   const changed=!!contentSnapshot&&["slug","content_type","title","summary","body","locale","category","canonical_url"].some(key=>(contentSnapshot[key]||"")!==(data[key]||""))||
    !!contentSnapshot&&JSON.stringify(contentSnapshot.tags||[])!==JSON.stringify(data.tags);
   if(currentContentStatus==="approved"&&changed&&nextStatus!=="review"){
    if(!window.confirm("ویرایش، تأیید قبلی را باطل می‌کند. محتوا به مرحله بازبینی برگردد؟"))return;
    nextStatus="review";$("#contentWorkflowStatus").value="review";
   }
   if(nextStatus==="published"&&currentContentStatus!=="approved"&&currentContentStatus!=="published"){
    $("#contentError").textContent="محتوا باید ابتدا به مرحله تأیید برسد.";
    return;
   }
   const needsPublishConfirmation=nextStatus==="published"&&currentContentStatus!=="published"||
    currentContentStatus==="published"&&changed;
   if(needsPublishConfirmation){
    if(!window.confirm("این اقدام محتوای عمومی را منتشر یا به‌روزرسانی می‌کند. ادامه می‌دهی؟"))return;
    data.confirm_publish=true;
   }
   if(nextStatus==="archived"&&currentContentStatus!=="archived"&&!window.confirm("محتوا از فهرست عمومی خارج و بایگانی شود؟"))return;
   data.status=nextStatus;
   const result=await api("/v1/admin/content/"+encodeURIComponent(entryId),{method:"PATCH",body:JSON.stringify(data)});
   await openContent(result.item.id);
   $("#contentStatus").textContent="محتوا و نسخه جدید ذخیره شد.";
  }
  await loadContentAudit();
 }catch(error){$("#contentError").textContent=error.message;}
 finally{$("#contentSave").disabled=false;}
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
$("#refresh").addEventListener("click",()=>Promise.all([load(),loadRetention(),loadDashboard(),loadAudit(),loadContent(),loadContentAudit(),loadServices(),loadAnalytics()]).catch(e=>$("#error").textContent=e.message));
$("#refreshServices").addEventListener("click",()=>loadServices().catch(()=>{}));
Promise.all([load(),loadRetention(),loadDashboard(),loadAudit(),loadContent(),loadContentAudit(),loadServices()]).catch(e=>$("#error").textContent=e.message));
$("#filter").addEventListener("change",()=>load().catch(e=>$("#error").textContent=e.message));
$("#ticketSearch").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>load().catch(e=>$("#error").textContent=e.message),250)});
$("#loadMore").addEventListener("click",()=>load({append:true}).catch(e=>$("#error").textContent=e.message));
$("#loadMoreRetention").addEventListener("click",()=>loadRetention({append:true}).catch(e=>$("#error").textContent=e.message));
$("#loadMoreAudit").addEventListener("click",()=>loadAudit({append:true}));
$("#refreshAnalytics").addEventListener("click",()=>loadAnalytics());
$("#analyticsDays").addEventListener("change",()=>loadAnalytics());
$("#contentEditor").addEventListener("submit",saveContent);
$("#contentNew").addEventListener("click",resetContentEditor);
$("#contentSearch").addEventListener("input",()=>{clearTimeout(contentSearchTimer);contentSearchTimer=setTimeout(()=>loadContent().catch(e=>$("#contentError").textContent=e.message),250)});
$("#contentFilterStatus").addEventListener("change",()=>loadContent().catch(e=>$("#contentError").textContent=e.message));
$("#contentFilterType").addEventListener("change",()=>loadContent().catch(e=>$("#contentError").textContent=e.message));
$("#contentLoadMore").addEventListener("click",()=>loadContent({append:true}));
$("#contentAuditMore").addEventListener("click",()=>loadContentAudit({append:true}));
$("#loadOlderMessages").addEventListener("click",async()=>{if(!selected||!messageCursor||messageLoading)return;messageLoading=true;const button=$("#loadOlderMessages"),id=selected,cursor=messageCursor;button.disabled=true;try{await open(id,{append:true,cursor})}catch(e){$("#error").textContent=e.message}finally{messageLoading=false;button.disabled=false}});

$("#loadOlderStatusHistory").addEventListener("click",async()=>{if(!selected||!statusCursor||statusLoading)return;statusLoading=true;const button=$("#loadOlderStatusHistory"),id=selected,cursor=statusCursor;button.disabled=true;try{const params=new URLSearchParams({status_limit:"50",status_cursor:cursor});const page=await api("/v1/admin/support/tickets/"+id+"?"+params.toString());if(selected!==id)return;appendStatusHistory(page.status_history,true);statusCursor=page.status_history_next_cursor||null;button.hidden=!page.status_history_has_more;}catch(e){$("#error").textContent=e.message}finally{statusLoading=false;button.disabled=false}});
$("#ticketStatus").addEventListener("change",async e=>{if(!selected)return;try{await api("/v1/admin/support/tickets/"+selected+"/status",{method:"PATCH",body:JSON.stringify({status:e.target.value})});await load();await open(selected)}catch(x){$("#error").textContent=x.message}});
$("#reply").addEventListener("submit",async e=>{e.preventDefault();if(!selected)return;const input=$("#replyText"),message=input.value.trim();if(!message)return;try{await api("/v1/admin/support/tickets/"+selected+"/messages",{method:"POST",body:JSON.stringify({message})});input.value="";await open(selected);await load()}catch(x){$("#error").textContent=x.message}});
Promise.all([load(),loadRetention(),loadDashboard(),loadAudit(),loadContent(),loadContentAudit(),loadAnalytics(),loadFrasoBridgeStatus()]).catch(e=>{$("#status").textContent="خطا در بارگذاری";$("#error").textContent=e.message});
  </script></body></html>`;
  return new Response(page,{status:200,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'","X-Request-ID":id}});
}
const MODULE_CATEGORIES=new Set(["ai","dev","learn","create","workspace"]);
const ANALYTICS_EVENTS=new Set(["page_view","tool_open","content_open","assistant_open","support_open"]);
const ANALYTICS_ROUTES=new Set(["home","identity","learn","projects","knowledge","research","academy","python","tools","json_workbench","content","studio","subtitle_studio","contact","privacy"]);
async function collectAnalyticsEvent(req,env,id){
 if(!env.DB)return json(req,env,id,503,fail("database_unavailable","ثبت آمار در دسترس نیست.",id));
 const parsed=await body(req,2048);
 if(!parsed.ok)return json(req,env,id,parsed.status,fail("invalid_analytics_event","ساختار رویداد نامعتبر است.",id));
 const value=parsed.value;
 const allowed=new Set(["consent","event","route"]);
 if(Object.keys(value).some(key=>!allowed.has(key))||value.consent!==true)
  return json(req,env,id,400,fail(value.consent===true?"invalid_analytics_event":"consent_required","برای ثبت آمار ناشناس، رضایت صریح لازم است.",id));
 if(typeof value.event!=="string"||!ANALYTICS_EVENTS.has(value.event)||typeof value.route!=="string"||!ANALYTICS_ROUTES.has(value.route))
  return json(req,env,id,400,fail("invalid_analytics_event","نوع رویداد یا مسیر مجاز نیست.",id));
 if(!await limit(env.DB,"analytics-events",req,60))
  return json(req,env,id,429,fail("rate_limited","تعداد رویدادها بیش از حد مجاز است.",id));
 const now=new Date().toISOString(),eventDate=now.slice(0,10);
 await env.DB.prepare("INSERT INTO privacy_safe_analytics_daily(event_date,event_type,route_key,event_count,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(event_date,event_type,route_key) DO UPDATE SET event_count=MIN(privacy_safe_analytics_daily.event_count+1,10000000),updated_at=excluded.updated_at")
  .bind(eventDate,value.event,value.route,now).run();
 return json(req,env,id,202,{accepted:true,request_id:id});
}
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
,
  env.DB.prepare("DELETE FROM privacy_safe_analytics_daily WHERE event_date < date('now', '-90 days')"),
  ...(env.HUB_RELAY_ENABLED==="true"?[
   env.DB.prepare("DELETE FROM hub_connector_nonces WHERE expires_at <= ?").bind(nowSeconds),
   env.DB.prepare("DELETE FROM hub_connector_challenges WHERE expires_at <= ? AND (used_at IS NULL OR used_at <= ?)").bind(nowSeconds,nowSeconds-86400),
   env.DB.prepare("DELETE FROM hub_connector_pull_batches WHERE expires_at <= ?").bind(nowSeconds),
   env.DB.prepare("DELETE FROM hub_assistant_relay_requests WHERE purge_after <= ?").bind(nowSeconds)
  ]:[])
 ]);
}
function configuredSupportRetention(env){const days=Number(env.SUPPORT_RETENTION_DAYS??0);return Number.isInteger(days)&&days>=30&&days<=365?days:null;}
async function ready(env){try{if(!env.DB)return false;const result=await env.DB.prepare("SELECT 1 AS ok").first();if(result?.ok!==1)return false;let names=["support_message_idempotency","admin_audit_events","content_entries","content_revisions","admin_content_audit_events","privacy_safe_analytics_daily"];if(env.HUB_RELAY_ENABLED==="true")names=names.concat(["hub_connector_challenges","hub_connectors","hub_connector_nonces","hub_assistant_relay_requests","hub_connector_pull_batches","hub_connector_audit_events"]);const required=new Set(names);const rows=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ("+names.map(name=>"'"+name+"'").join(",")+")").all();for(const row of rows.results||[])required.delete(row.name);return required.size===0;}catch{return false;}}
export default{async fetch(req,env){const id=requestIdFor(req);try{const u=new URL(req.url);if(req.method==="OPTIONS")return preflight(req,env,id);const relaySelfRevoke=u.pathname==="/v1/hub-connectors/self"&&req.method==="DELETE";if(!["GET","POST","PATCH"].includes(req.method)&&!relaySelfRevoke)return json(req,env,id,405,fail("method_not_allowed","روش درخواست پشتیبانی نمی‌شود.",id));if(u.pathname==="/admin"&&req.method==="GET"){const identity=await adminIdentity(req,env);if(!identity)return json(req,env,id,401,fail("admin_auth_required","دسترسی مدیریتی تأیید نشد.",id));return adminPage(identity,id);}if(u.pathname==="/v1/health/live"&&req.method==="GET")return json(req,env,id,200,{status:"ok",service:SERVICE,request_id:id});if(u.pathname==="/v1/health/ready"&&req.method==="GET"){const ok=await ready(env);const retentionDays=configuredSupportRetention(env);return json(req,env,id,ok?200:503,{status:ok?"ready":"not_ready",service:SERVICE,dependencies:{database:ok?"ready":"unavailable"},features:{publicSupport:ok&&retentionDays!==null,supportTracking:ok,supportConsentRequired:true,supportRetentionDays:retentionDays},request_id:id});}if(u.pathname==="/v1/content"&&req.method==="GET")return await publicContent(req,env,id,u);const publicContentMatch=/^\/v1\/content\/([a-z0-9-]{3,100})$/.exec(u.pathname);if(publicContentMatch&&req.method==="GET")return await publicContent(req,env,id,u,publicContentMatch[1]);if(u.pathname==="/v1/modules"&&req.method==="GET")return await listModules(req,env,id,u);if(u.pathname==="/v1/analytics/events"&&req.method==="POST")return await collectAnalyticsEvent(req,env,id);if(u.pathname==="/v1/assistant/chat"&&req.method==="POST")return await assistant(req,env,id);if(u.pathname==="/v1/assistant/chat/stream"&&req.method==="POST")return await assistantStream(req,env,id);const relayPublicResponse=await handleHubRelayPublic(req,env,id,u.pathname);if(relayPublicResponse)return withGatewayCors(req,env,relayPublicResponse);const relayConnectorResponse=await handleHubRelayConnector(req,env,id,u.pathname);if(relayConnectorResponse)return relayConnectorResponse;if(u.pathname==="/v1/support/tickets"&&req.method==="POST"){const p=await body(req);if(!p.ok)return json(req,env,id,p.status,fail("invalid_json","بدنه درخواست نامعتبر است.",id));if(p.value.consent!==true)return json(req,env,id,400,fail("consent_required","برای ثبت درخواست، تأیید اطلاعیهٔ حریم خصوصی لازم است.",id));if(configuredSupportRetention(env)===null)return json(req,env,id,503,fail("support_retention_required","ثبت درخواست جدید تا زمان تعیین دوره نگهداری امن فعال نیست.",id));return await createTicket(req,env,id,p.value);}const t=/^\/v1\/support\/tickets\/([A-Z0-9-]{8,20})(\/messages)?$/.exec(u.pathname);if(t)return await publicTicket(req,env,id,t[1],Boolean(t[2]));if(u.pathname.startsWith("/v1/admin/"))return await admin(req,env,id,u.pathname);return json(req,env,id,404,fail("not_found","مسیر API پیدا نشد.",id));}catch(error){try{console.error(JSON.stringify({event:"gateway_request_failed",request_id:id,method:req.method,error_name:String(error?.name||"Error").slice(0,48)}));}catch{}return json(req,env,id,503,fail("service_unavailable","سرویس موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کن.",id));}},async scheduled(controller,env){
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
   rate_limit_buckets:changes[3]??0,
   analytics_daily_aggregates:changes[4]??0
  }
 }));
}};