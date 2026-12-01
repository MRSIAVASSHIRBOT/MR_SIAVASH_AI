export const PROMPT_SCHEMA = "mr-siavash-ai-prompt-library";
export const SESSION_SCHEMA = "mr-siavash-ai-local-sessions";
export const PROMPT_STORAGE_KEY = "mr-siavash-ai.prompts.v1";
export const SESSION_STORAGE_KEY = "mr-siavash-ai.sessions.v1";
export const MAX_PROMPTS = 60;
export const MAX_SESSIONS = 20;
export const MAX_MESSAGES = 40;
export const MAX_PROMPT_BYTES = 100 * 1024;
export const PROMPT_CATEGORIES = Object.freeze(["learning","engineering","writing","research","planning","other"]);

export const BUILTIN_PROMPTS = Object.freeze([
  { id:"builtin-learning-mentor",title:"مربی یادگیری مرحله‌به‌مرحله",category:"learning",description:"یادگیری مفهومی همراه مثال و تمرین",content:"نقش یک مربی فنی دقیق را داشته باش. موضوع «[موضوع]» را به فارسی و از سطح مقدماتی آموزش بده. ابتدا پیش‌نیازها را مشخص کن، سپس مفهوم را با مثال واقعی توضیح بده، یک تمرین کوچک بده و در پایان از من بخواه راه‌حل خودم را تحلیل کنم. پاسخ را به بخش‌های کوتاه تقسیم کن و دانسته‌های من را فرض نگیر." },
  { id:"builtin-code-review",title:"بازبینی مهندسی کد",category:"engineering",description:"بررسی کیفیت، خطا، امنیت و نگهداشت‌پذیری",content:"کد زیر را مانند یک مهندس ارشد نرم‌افزار بازبینی کن. ابتدا رفتار فعلی را خلاصه کن، سپس ایرادها را بر اساس شدت مرتب کن. برای هر ایراد، محل، دلیل، اثر احتمالی و اصلاح پیشنهادی را بنویس. فرض نکن تستی اجرا شده است. در صورت نبود اطلاعات کافی، سؤال مشخص بپرس. کد: [کد را اینجا قرار بده]" },
  { id:"builtin-debug",title:"عیب‌یابی نظام‌مند",category:"engineering",description:"از نشانه تا علت ریشه‌ای",content:"برای مسئله زیر یک فرایند عیب‌یابی مرحله‌ای طراحی کن. بین واقعیت مشاهده‌شده، فرضیه و نتیجه آزمایش تفاوت بگذار. ابتدا محتمل‌ترین علت‌ها را فهرست کن، سپس کم‌خطرترین آزمایش تشخیصی را پیشنهاد بده. تا وقتی شواهد کافی نداریم، علت قطعی اعلام نکن. مسئله و خطا: [شرح مسئله]" },
  { id:"builtin-project-architect",title:"معمار پروژه",category:"planning",description:"تبدیل ایده به طراحی و مراحل قابل تحویل",content:"این ایده را به یک طرح مهندسی قابل اجرا تبدیل کن: [ایده]. مسئله اصلی، کاربران، محدوده نسخه اول، معماری پیشنهادی، مرزهای امنیتی، وابستگی‌ها، معیارهای پذیرش و ریسک‌ها را مشخص کن. قابلیت‌های نمایشی را از قابلیت‌های عملیاتی جدا کن. برای نسخه اول فقط ضروری‌ترین اجزا را انتخاب کن." },
  { id:"builtin-research-brief",title:"خلاصه پژوهشی مستند",category:"research",description:"ساختاردهی مسئله و درجه اطمینان شواهد",content:"درباره «[موضوع]» یک یادداشت پژوهشی بساز. ادعاها را از تفسیر و فرضیه جدا کن، تاریخ و محدوده اعتبار داده‌ها را مشخص کن و برای هر ادعای مهم منبع معتبر بخواه. اگر شواهد کافی نیست، صریحاً بگو. در پایان پرسش‌های باز و مسیر بررسی بعدی را بنویس." },
  { id:"builtin-writing-editor",title:"ویراستار شفاف و طبیعی",category:"writing",description:"بازنویسی روشن بدون لحن مصنوعی",content:"متن زیر را برای مخاطب مشخص‌شده بازنویسی کن. معنی و اطلاعات اصلی را حفظ کن، جمله‌های کلیشه‌ای و تکراری را حذف کن و لحن طبیعی و دقیق داشته باش. چیزی را که در متن منبع نیست اختراع نکن. متن: [متن]؛ مخاطب: [مخاطب]؛ لحن: [لحن]" }
]);

const ISO_DATE=/^\d{4}-\d{2}-\d{2}T/;
const SAFE_ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{5,79}$/;
function boundedString(value,max,label,allowEmpty=false){
 if(typeof value!=="string"||value.length>max||(!allowEmpty&&!value.trim())) throw new Error(label+" معتبر نیست.");
 return value.trim();
}
function validDate(value,label){
 if(typeof value!=="string"||!ISO_DATE.test(value)||Number.isNaN(Date.parse(value))) throw new Error(label+" معتبر نیست.");
 return value;
}
export function normalizeSearchTerm(value){
 return String(value||"").normalize("NFKC").toLocaleLowerCase("fa").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u064b-\u065f\u0670\u0640]/g,"").replace(/\u200c/g," ").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}
export function validatePrompts(value){
 if(!Array.isArray(value)||value.length>MAX_PROMPTS) throw new Error("تعداد الگوهای ذخیره‌شده معتبر نیست.");
 const ids=new Set();
 return value.map(item=>{
  if(!item||typeof item!=="object"||Array.isArray(item)) throw new Error("ساختار الگو معتبر نیست.");
  if(typeof item.id!=="string"||!SAFE_ID.test(item.id)||ids.has(item.id)) throw new Error("شناسه الگو معتبر نیست.");
  ids.add(item.id);
  if(!PROMPT_CATEGORIES.includes(item.category)) throw new Error("دسته‌بندی الگو معتبر نیست.");
  return {id:item.id,title:boundedString(item.title,80,"عنوان"),category:item.category,description:boundedString(item.description||"",140,"توضیح",true),content:boundedString(item.content,4000,"متن الگو"),createdAt:validDate(item.createdAt,"زمان ایجاد"),updatedAt:validDate(item.updatedAt,"زمان ویرایش")};
 });
}
export function createPromptRecord(input,idFactory=()=> "prompt-"+crypto.randomUUID()){
 const now=new Date().toISOString();
 return validatePrompts([{id:idFactory(),title:input.title,category:input.category,description:input.description||"",content:input.content,createdAt:now,updatedAt:now}])[0];
}
export function parsePromptImport(text){
 if(typeof text!=="string"||new TextEncoder().encode(text).byteLength>MAX_PROMPT_BYTES) throw new Error("فایل الگو بیش از اندازه مجاز است.");
 let parsed;
 try{parsed=JSON.parse(text);}catch{throw new Error("فایل JSON معتبر نیست.");}
 if(!parsed||parsed.schema!==PROMPT_SCHEMA||parsed.version!==1) throw new Error("نسخه یا قالب فایل کتابخانه پشتیبانی نمی‌شود.");
 return validatePrompts(parsed.prompts);
}
export function mergePrompts(current,incoming){
 const existing=validatePrompts(current), added=validatePrompts(incoming), ids=new Set(existing.map(item=>item.id)), merged=[...existing];
 for(const prompt of added){
  if(ids.has(prompt.id)){const replacement={...prompt,id:"import-"+crypto.randomUUID()};merged.push(replacement);ids.add(replacement.id);}
  else{merged.push(prompt);ids.add(prompt.id);}
 }
 if(merged.length>MAX_PROMPTS) throw new Error("ظرفیت کتابخانه پر شده است؛ ابتدا چند الگو را حذف کن.");
 return validatePrompts(merged);
}
export function serializePromptExport(prompts){
 return JSON.stringify({schema:PROMPT_SCHEMA,version:1,exportedAt:new Date().toISOString(),prompts:validatePrompts(prompts)},null,2);
}
export function validateMessages(messages){
 if(!Array.isArray(messages)||messages.length>MAX_MESSAGES) throw new Error("تعداد پیام‌های نشست معتبر نیست.");
 return messages.map(message=>{
  if(!message||typeof message!=="object"||!["user","assistant"].includes(message.role)) throw new Error("نقش پیام معتبر نیست.");
  return {role:message.role,content:boundedString(message.content,12000,"متن پیام")};
 });
}
export function validateSessions(value){
 if(!Array.isArray(value)||value.length>MAX_SESSIONS) throw new Error("تعداد نشست‌های ذخیره‌شده معتبر نیست.");
 const ids=new Set();
 return value.map(session=>{
  if(!session||typeof session!=="object"||Array.isArray(session)) throw new Error("ساختار نشست معتبر نیست.");
  if(typeof session.id!=="string"||!SAFE_ID.test(session.id)||ids.has(session.id)) throw new Error("شناسه نشست معتبر نیست.");
  ids.add(session.id);
  const messages=validateMessages(session.messages);
  if(!messages.some(message=>message.role==="user")) throw new Error("نشست باید دست‌کم یک پیام کاربر داشته باشد.");
  return {id:session.id,title:boundedString(session.title,90,"عنوان نشست"),createdAt:validDate(session.createdAt,"زمان ایجاد نشست"),updatedAt:validDate(session.updatedAt,"زمان ویرایش نشست"),messages};
 }).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
}
export function sessionToMarkdown(session){
 const validated=validateSessions([session])[0];
 const lines=["# "+validated.title,"","ذخیره‌شده به‌صورت محلی · "+validated.updatedAt,""];
 for(const message of validated.messages){lines.push(message.role==="user"?"## شما":"## دستیار","",""+message.content,"");}
 return lines.join("\n");
}
export function formatPromptCategory(category){
 return ({learning:"یادگیری",engineering:"مهندسی",writing:"نگارش",research:"پژوهش",planning:"برنامه‌ریزی",other:"متفرقه"})[category]||"متفرقه";
}
