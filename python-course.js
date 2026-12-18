(()=>{"use strict";const lessons=[["پایتون چیست؟","پایتون زبانی خوانا برای خودکارسازی، وب، تحلیل داده و هوش مصنوعی است. Python 3 را نصب کن؛ با python --version نسخه را بررسی کن. فایل hello.py بساز و با python hello.py اجرا کن.",["print('سلام دنیا!')","print('اولین برنامه پایتون من')"],["سلام دنیا!","اولین برنامه پایتون من"],"کدام تابع متن را نمایش می‌دهد؟",["show()","print()","echo()","write()"],1,"print() متن یا مقدار را در خروجی نشان می‌دهد."],["دستورها و کامنت‌ها","هر خط می‌تواند یک دستور باشد. برای توضیح کد از # استفاده می‌کنیم؛ مفسر آن را اجرا نمی‌کند. متن را داخل کوتیشن قرار بده.",["# این یک کامنت است","print('Python')","print('سلام')"],["Python","سلام"],"نماد کامنت تک‌خطی چیست؟",["//","#","<!--","**"],1,"علامت # کامنت را آغاز می‌کند."],["متغیرها و انواع داده","متغیر نامی برای مقدار است. int عدد صحیح، float اعشاری، str متن و bool مقدار منطقی است. = انتساب و == مقایسه است.",["name = 'Siavash'","age = 16","ratio = 12.5","active = True","print(type(age).__name__)","print(type(ratio).__name__)"],["int","float"],"نوع مناسب عدد اعشاری چیست؟",["str","bool","float","int"],2,"float برای اعداد اعشاری است."],["ورودی و تبدیل نوع","input() ورودی را همیشه به شکل str می‌دهد. برای محاسبه از int() یا float() استفاده کن. ورودی نامعتبر ممکن است ValueError ایجاد کند.",["name = input('نام؟ ')","age = int(input('سن؟ '))","print('سلام', name)","print('سال بعد:', age + 1)"],["نام؟ سیاوش","سن؟ 16","سلام سیاوش","سال بعد: 17"],"نوع خروجی input() چیست؟",["int","float","str","bool"],2,"input() همیشه رشته برمی‌گرداند."],["عملگرهای محاسباتی","+ جمع، - تفریق، * ضرب، / تقسیم، // خارج‌قسمت صحیح، % باقی‌مانده و ** توان است. مقایسه‌هایی مثل > و == نتیجه True یا False می‌دهند.",["price = 125","count = 3","print(price * count)","print(17 % 5)","print(2 ** 3)"],["375","2","8"],"نتیجه 17 % 5 چیست؟",["3","2","5","12"],1,"% باقی‌مانده تقسیم را می‌دهد."],["شرط‌ها: if و elif و else","if شرط را بررسی می‌کند. اگر برقرار نبود می‌توان elif و در پایان else نوشت. بلوک‌ها با تورفتگی مشخص می‌شوند؛ معمولاً چهار فاصله استفاده کن.",["score = 17","if score >= 18:","    print('عالی')","elif score >= 10:","    print('قبول')","else:","    print('تمرین بیشتر')"],["قبول"],"اگر score برابر ۸ باشد کدام شاخه اجرا می‌شود؟",["if","elif","else","هیچ‌کدام"],2,"دو شرط نخست نادرست‌اند؛ پس else اجرا می‌شود."],["حلقه for و range","for روی اعضای دنباله حرکت می‌کند. range(1, 6) اعداد ۱ تا ۵ را می‌سازد؛ انتهای بازه شامل نمی‌شود.",["for n in range(1, 6):","    print(n)"],["1","2","3","4","5"],"range(2, 5) چه اعدادی می‌دهد؟",["2, 3, 4","2, 3, 4, 5","0, 1, 2, 3, 4","3, 4, 5"],0,"ابتدای بازه شامل و انتهای آن خارج است."],["حلقه while","while تا وقتی شرط True باشد اجرا می‌شود. مقدار شرط را به‌روز کن تا حلقه بی‌نهایت نشود. break حلقه را می‌شکند و continue به دور بعد می‌رود.",["count = 1","while count <= 3:","    print('مرحله', count)","    count += 1"],["مرحله 1","مرحله 2","مرحله 3"],"اگر شرط while همیشه True بماند چه می‌شود؟",["یک بار اجرا می‌شود","ممکن است بی‌نهایت ادامه یابد","خودکار حذف می‌شود","خروجی صفر می‌دهد"],1,"بدون تغییر شرط یا توقف، حلقه ادامه می‌یابد."],["لیست‌ها","لیست مجموعه‌ای مرتب و قابل تغییر است. اندیس از صفر شروع می‌شود. append() عضو اضافه و len() تعداد اعضا را برمی‌گرداند.",["tools = ['Python', 'Git', 'Linux']","tools.append('SQL')","print(tools[0])","print(len(tools))"],["Python","4"],"اندیس اولین عضو لیست چیست؟",["0","1","-1","بستگی دارد"],0,"اندیس‌گذاری از صفر آغاز می‌شود."],["دیکشنری","دیکشنری داده‌ها را به صورت کلید و مقدار نگه می‌دارد. برای خواندن از person['name'] و برای مقدار پیش‌فرض از get() استفاده کن.",["person = {'name': 'Siavash', 'age': 16}","print(person['name'])","print(person.get('city', 'نامشخص'))"],["Siavash","نامشخص"],"کدام متد مقدار پیش‌فرض می‌پذیرد؟",["append()","get()","push()","insert()"],1,"dict.get(key, default) مقدار پیش‌فرض می‌دهد."],["توابع","تابع بخشی نام‌گذاری‌شده از کد است. پارامترها ورودی‌اند. return مقدار را برمی‌گرداند، در حالی که print فقط نمایش می‌دهد.",["def calculate_total(price, count):","    return price * count","","result = calculate_total(120, 3)","print(result)"],["360"],"کدام دستور نتیجه را از تابع برمی‌گرداند؟",["print","input","return","break"],2,"return نتیجه را به فراخواننده می‌دهد."],["خطاها و پروژه پایانی","تبدیل متن غیرعددی به int باعث ValueError می‌شود؛ آن را با try و except مدیریت کن. در پروژه هزینه‌ها را در لیست نگه دار، مجموع را حساب و با بودجه مقایسه کن.",["age_text = 'نامعتبر'","try:","    age = int(age_text)","except ValueError:","    print('سن باید عدد باشد')","","expenses = [120, 85, 45]","budget = 300","total = sum(expenses)","print('مجموع:', total)","print('مانده:', budget - total)","if total <= budget:","    print('در محدوده بودجه')","else:","    print('بیش از بودجه')"],["سن باید عدد باشد","مجموع: 250","مانده: 50","در محدوده بودجه"],"اگر هزینه ۷۰ واحدی اضافه شود مجموع جدید چیست؟",["250","300","320","370"],2,"۲۵۰ + ۷۰ برابر ۳۲۰ است."]];const practiceTasks=[{"title":"ساخت اولین خروجی شخصی","prompt":"برنامه‌ای بنویس که سه خط اطلاعات ثابت را با print() نمایش دهد: نام پروژه، نسخه Python و هدف یادگیری.","steps":["یک فایل profile.py بساز.","برای هر خط یک دستور print() بنویس.","فایل را اجرا و خروجی را بررسی کن."],"criteria":["هر سه خط در خروجی دیده شوند.","هر دستور print مستقل و خوانا باشد.","هیچ خطای نحوی وجود نداشته باشد."],"example":"پروژه: دفتر یادگیری\nزبان: Python 3\nهدف: تمرین روزانه"},{"title":"نوشتن کد خوانا با کامنت","prompt":"یک کارت معرفی کوتاه در ترمینال چاپ کن و با کامنت‌ها بخش‌های کد را از هم جدا کن.","steps":["یک کامنت برای معرفی برنامه بنویس.","با print() عنوان و دو موضوع آموزشی را نمایش بده.","بین بخش‌ها از خط خالی و نام‌گذاری روشن استفاده کن."],"criteria":["کامنت با # شروع شود.","کامنت به‌عنوان خروجی نمایش داده نشود.","متن‌ها به همان ترتیب نمایش داده شوند."],"example":"دفتر یادگیری\nموضوع اول: Python\nموضوع دوم: Linux"},{"title":"ساخت نمایه با متغیرها و نوع داده","prompt":"اطلاعات یک پروژه را در متغیرها ذخیره کن و مقدار و نوع هر متغیر را نمایش بده.","steps":["یک متغیر str برای نام پروژه بساز.","یک متغیر int برای تعداد فصل‌ها و یک float برای زمان تخمینی بساز.","یک متغیر bool برای وضعیت تکمیل بساز.","با type() نوع هر مقدار را بررسی کن."],"criteria":["چهار نوع str، int، float و bool استفاده شوند.","برای انتساب از = استفاده شود.","نوع‌ها درست گزارش شوند."],"example":"str\nint\nfloat\nbool"},{"title":"دریافت ورودی و تبدیل نوع","prompt":"برنامه‌ای بساز که نام کاربر و تعداد سال‌های تجربه او را بگیرد و مقدار عددی را یک واحد افزایش دهد.","steps":["نام را با input() دریافت کن.","مقدار عددی را با int(input(...)) دریافت کن.","نام و مقدار جدید را با print() نمایش بده.","برنامه را با ورودی نمونه اجرا کن."],"criteria":["ورودی متنی بدون تبدیل باقی بماند.","ورودی عددی پیش از محاسبه به int تبدیل شود.","برای ورودی نمونه 16، مقدار بعدی 17 باشد."],"example":"نام؟ سیاوش\nسال تجربه؟ 16\nسلام سیاوش\nسال بعد: 17"},{"title":"ماشین‌حساب ساده با عملگرها","prompt":"با دو مقدار ثابت، حاصل‌ضرب، باقی‌مانده تقسیم و توان را محاسبه و چاپ کن.","steps":["دو متغیر عددی تعریف کن.","حاصل‌ضرب آن‌ها را با * محاسبه کن.","باقی‌مانده 17 تقسیم بر 5 را با % به دست بیاور.","مقدار 2 به توان 3 را با ** محاسبه کن."],"criteria":["نتیجه ضرب برای 125 و 3 برابر 375 باشد.","باقی‌مانده 17 بر 5 برابر 2 باشد.","توان 2 به 3 برابر 8 باشد."],"example":"375\n2\n8"},{"title":"دسته‌بندی نتیجه با شرط‌ها","prompt":"بر اساس امتیاز یک آزمون، وضعیت «عالی»، «قبول» یا «نیازمند تمرین» را نمایش بده.","steps":["score را یک بار با 19، سپس 14 و سپس 8 آزمایش کن.","برای امتیاز 18 یا بیشتر، وضعیت عالی را چاپ کن.","برای امتیاز 10 تا کمتر از 18، وضعیت قبول را چاپ کن.","در سایر حالت‌ها پیام نیازمند تمرین را چاپ کن."],"criteria":["مرزهای 18 و 10 درست بررسی شوند.","ترتیب شرط‌ها از بازه بالاتر به پایین‌تر باشد.","برای هر مقدار فقط یک پیام چاپ شود."],"example":"امتیاز 19: عالی\nامتیاز 14: قبول\nامتیاز 8: نیازمند تمرین"},{"title":"گزارش‌گیری با حلقه for","prompt":"با حلقه for اعداد 1 تا 5 را نمایش بده و در پایان مجموع آن‌ها را چاپ کن.","steps":["یک متغیر total با مقدار صفر بساز.","روی range(1, 6) حلقه بزن.","در هر دور عدد را نمایش بده و به total اضافه کن.","پس از حلقه، مجموع را چاپ کن."],"criteria":["اعداد 1 تا 5 دقیقاً یک بار نمایش داده شوند.","مجموع نهایی برابر 15 باشد.","افزایش total داخل حلقه انجام شود."],"example":"1\n2\n3\n4\n5\nمجموع: 15"},{"title":"شمارنده کنترل‌شده با while","prompt":"یک شمارنده بساز که از 1 تا 3 حرکت کند و در هر دور شماره مرحله را چاپ کند.","steps":["count را برابر 1 قرار بده.","شرط حلقه را count <= 3 بنویس.","درون حلقه مقدار count را چاپ کن.","در پایان هر دور count را یک واحد افزایش بده."],"criteria":["حلقه دقیقاً سه بار اجرا شود.","مقدار شمارنده در هر دور تغییر کند.","برنامه بدون حلقه بی‌نهایت پایان یابد."],"example":"مرحله 1\nمرحله 2\nمرحله 3"},{"title":"مدیریت فهرست ابزارها","prompt":"یک فهرست از ابزارهای آموزشی بساز، یک ابزار جدید اضافه کن و اولین عضو و تعداد کل را نمایش بده.","steps":["یک لیست شامل Python، Git و Linux بساز.","با append() مقدار SQL را اضافه کن.","عضو اندیس صفر را چاپ کن.","تعداد اعضا را با len() نمایش بده."],"criteria":["ترتیب اولیه اعضا حفظ شود.","SQL به انتهای فهرست اضافه شود.","تعداد نهایی اعضا برابر 4 باشد."],"example":"Python\n4"},{"title":"ثبت مشخصات با دیکشنری","prompt":"مشخصات یک دستگاه آزمایشگاهی را با دیکشنری نگه دار و برای کلیدی که وجود ندارد مقدار پیش‌فرض نمایش بده.","steps":["دیکشنری device را با کلیدهای name و os بساز.","مقدار name را با دسترسی کلیدی نمایش بده.","با get() مقدار کلید location را با پیش‌فرض «نامشخص» دریافت کن."],"criteria":["داده‌ها به شکل کلید و مقدار ذخیره شوند.","برای کلید موجود مقدار درست نمایش داده شود.","کلید غایب باعث KeyError نشود."],"example":"Lab PC\nنامشخص"},{"title":"تابع محاسبه هزینه","prompt":"تابعی به نام calculate_total بنویس که قیمت و تعداد را دریافت کند و حاصل‌ضرب را با return برگرداند.","steps":["تابع را با دو پارامتر تعریف کن.","داخل تابع نتیجه price * count را return کن.","تابع را با 120 و 3 فراخوانی کن.","مقدار برگشتی را با print() نمایش بده."],"criteria":["تابع دو پارامتر داشته باشد.","از return برای برگرداندن مقدار استفاده شود.","خروجی نمونه برابر 360 باشد."],"example":"360"},{"title":"پروژه پایانی: پایش هزینه‌ها","prompt":"برنامه‌ای بساز که مجموع چند هزینه را محاسبه کند، مانده بودجه را نشان دهد و ورودی عددی نامعتبر را مدیریت کند.","steps":["یک لیست expenses و متغیر budget تعریف کن.","با sum() مجموع هزینه‌ها را حساب کن.","مانده بودجه را محاسبه کن.","با try/except تبدیل یک متن به int را آزمایش کن.","با if مشخص کن مجموع در محدوده بودجه هست یا نه."],"criteria":["ValueError با except مدیریت شود.","مجموع و مانده بودجه درست محاسبه شوند.","برای مجموع کمتر یا مساوی بودجه پیام مناسب نمایش داده شود.","برنامه بدون وابستگی خارجی کار کند."],"example":"سن باید عدد باشد\nمجموع: 250\nمانده: 50\nدر محدوده بودجه"}];if(practiceTasks.length!==lessons.length)throw new Error("Python practice task coverage mismatch");const key="mr-siavash-ai.python-course.v1",$=s=>document.querySelector(s);let current=0,done=new Set();
function load(){try{const x=JSON.parse(localStorage.getItem(key)||"null");if(x&&x.v===1&&Array.isArray(x.done)&&x.done.length<=12&&x.done.every(n=>Number.isInteger(n)&&n>=0&&n<12)){done=new Set(x.done);if(Number.isInteger(x.current)&&x.current>=0&&x.current<12)current=x.current;}}catch{done=new Set();}}
function save(){try{localStorage.setItem(key,JSON.stringify({v:1,current,done:[...done]}));}catch{feedback("ذخیره پیشرفت در این مرورگر ممکن نیست.");}}
function feedback(t){$("#exerciseFeedback").textContent=t;}
function update(){const n=done.size;$("#progressText").textContent=n+" از ۱۲ درس";$("#progressFill").style.width=(n/12*100)+"%";$("#progressBar").setAttribute("aria-valuenow",n);$("#lessonList").querySelectorAll("button").forEach(b=>{const i=+b.dataset.i;b.classList.toggle("active",i===current);b.classList.toggle("done",done.has(i));b.setAttribute("aria-current",i===current?"step":"false");b.lastChild.textContent=done.has(i)?"✓":"·";});$("#markComplete").textContent=done.has(current)?"درس ثبت شده ✓":"علامت‌گذاری به‌عنوان یادگرفته‌شده";$("#previousLesson").disabled=current===0;$("#nextLesson").disabled=current===11;}
function list(){const root=$("#lessonList");root.replaceChildren();lessons.forEach((l,i)=>{const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.dataset.i=i;const n=document.createElement("span"),t=document.createElement("span"),s=document.createElement("span");n.textContent=String(i+1).padStart(2,"0");t.textContent=l[0];s.textContent=done.has(i)?"✓":"·";b.append(n,t,s);li.append(b);root.append(li);});}
function render(){const l=lessons[current];$("#lessonNumber").textContent="درس "+(current+1)+" از ۱۲";$("#lessonTitle").textContent=l[0];$("#lessonBody").textContent=l[1];$("#lessonCode").textContent=l[2].join("\n");$("#lessonOutput").textContent=l[3].join("\n");$("#exercisePrompt").textContent=l[4];const task=practiceTasks[current];$("#practiceTitle").textContent=task.title;$("#practicePrompt").textContent=task.prompt;const steps=$("#practiceSteps");steps.replaceChildren();task.steps.forEach(value=>{const item=document.createElement("li");item.textContent=value;steps.append(item);});const criteria=$("#practiceCriteria");criteria.replaceChildren();task.criteria.forEach(value=>{const item=document.createElement("li");item.textContent=value;criteria.append(item);});$("#practiceExample").textContent=task.example;const o=$("#exerciseOptions");o.replaceChildren();l[5].forEach((v,i)=>{const b=document.createElement("button");b.type="button";b.dataset.a=i;b.textContent=v;o.append(b);});feedback("");update();}
function select(i){if(i<0||i>=12)return;current=i;save();render();$("#lessonTitle").focus({preventScroll:true});}
function init(){if(!$("#lessonList"))return;load();const params=new URLSearchParams(location.hash.slice(1)),target=Number(params.get("lesson"));if(params.has("lesson")&&Number.isInteger(target)&&target>=0&&target<lessons.length)current=target;list();render();$("#lessonList").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)select(+b.dataset.i);});$("#exerciseOptions").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;const l=lessons[current],ok=+b.dataset.a===l[6];$("#exerciseOptions").querySelectorAll("button").forEach(x=>{x.disabled=true;x.classList.toggle("correct",+x.dataset.a===l[6]);x.classList.toggle("wrong",x===b&&!ok);});feedback((ok?"آفرین! ":"پاسخ درست نیست. ")+l[7]);if(ok){done.add(current);save();update();list();}});$("#markComplete").addEventListener("click",()=>{done.add(current);save();update();list();feedback("درس به‌عنوان یادگرفته‌شده ثبت شد.");});$("#previousLesson").addEventListener("click",()=>select(current-1));$("#nextLesson").addEventListener("click",()=>select(current+1));$("#resetProgress").addEventListener("click",()=>{if(!confirm("پیشرفت دوره پاک شود؟"))return;done.clear();current=0;save();list();render();});$("#copyCode").addEventListener("click",async()=>{try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText($("#lessonCode").textContent);$("#copyCode").textContent="کپی شد ✓";}catch{feedback("کپی خودکار ممکن نیست؛ کد را انتخاب و دستی کپی کن.");}});window.addEventListener("storage",e=>{if(e.key===key){load();list();render();}});}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();})();


/* Independent scene-based player: appended to the existing Python course bundle. */
(() => {
"use strict";
const player=document.querySelector("#pythonScenePlayer");
if(!player)return;
const $=selector=>player.querySelector(selector);
const chapters=[
{title:"شروع و اولین اجرا",topic:"نصب و آشنایی",lesson:0,scenes:[
["فایل نخست",7,"main.py","# main.py\nprint('سلام دنیا!')",["سلام دنیا!"],"پایتون را با یک فایل کوچک شروع می‌کنیم؛ لازم نیست از همان ابتدا پروژه‌ای بزرگ بسازی.","هر برنامه از دستورهای ساده و قابل فهم ساخته می‌شود."],
["اولین دستور print",7,"main.py","print('Python 3')\nprint('اولین اجرای من')",["Python 3","اولین اجرای من"],"تابع print متن یا مقدار را در خروجی نمایش می‌دهد.","هر فراخوانی print معمولاً یک خط تازه در خروجی می‌سازد."],
["چند خط خروجی",8,"main.py","print('یادگیری')\nprint('تمرین')\nprint('ساختن')",["یادگیری","تمرین","ساختن"],"می‌توانی چند دستور را پشت سر هم بنویسی و خروجی مرتب بگیری.","دستورها از بالا به پایین اجرا می‌شوند."],
["کامنت‌ها",7,"main.py","# این خط فقط توضیح است\nprint('کد اجرا شد')",["کد اجرا شد"],"علامت # یک کامنت تک‌خطی را آغاز می‌کند؛ کامنت برای توضیح کد است.","مفسر، متن کامنت را به‌عنوان دستور اجرا نمی‌کند."]
]},
{title:"متغیرها و انواع داده",topic:"ذخیره و شناخت داده",lesson:2,scenes:[
["ساخت متغیر",7,"variables.py","name = 'سیاوش'\nprint(name)",["سیاوش"],"متغیر نامی برای نگهداری یک مقدار است؛ مثل برچسبی روی یک جعبه.","در پایتون برای انتساب مقدار از = استفاده می‌کنیم."],
["عدد صحیح و اعشاری",8,"variables.py","age = 17\nratio = 12.5\nprint(age, ratio)",["17 12.5"],"عدد صحیح از نوع int و عدد اعشاری از نوع float است.","نوع داده مشخص می‌کند با یک مقدار چه عملیاتی می‌توان انجام داد."],
["مقدار منطقی",7,"types.py","active = True\nprint(type(active).__name__)",["bool"],"نوع bool دو مقدار منطقی دارد: True و False.","مقادیر منطقی در شرط‌ها کاربرد زیادی دارند."],
["بررسی نوع داده",8,"types.py","items = 4\nratio = 2.5\nname = 'Python'\nprint(type(items).__name__)\nprint(type(ratio).__name__)\nprint(type(name).__name__)",["int","float","str"],"با type() می‌توانی نوع یک مقدار را بررسی کنی.","str برای متن، int برای عدد صحیح و float برای عدد اعشاری است."]
]},
{title:"عملگرها و ورودی",topic:"دریافت و پردازش",lesson:4,scenes:[
["گرفتن ورودی",7,"input.py","name = input('نامت؟ ')\nprint('سلام', name)",["نامت؟ سیاوش","سلام سیاوش"],"تابع input() از کاربر ورودی می‌گیرد و آن را به شکل رشته برمی‌گرداند.","متن داخل پرانتز، پیام راهنمای ورودی است."],
["تبدیل نوع",7,"input.py","count = int('3')\nprint(count + 1)",["4"],"برای محاسبه با ورودی عددی، معمولاً باید رشته را با int() یا float() تبدیل کنی.","تبدیل متن نامعتبر می‌تواند خطای ValueError ایجاد کند."],
["محاسبه با عملگرها",7,"operators.py","price = 125\ncount = 3\nprint(price * count)",["375"],"عملگر * دو مقدار را در هم ضرب می‌کند؛ عملگرهای پایه را در برنامه‌های روزمره زیاد می‌بینی.","+ جمع، - تفریق، * ضرب و / تقسیم است."],
["باقی‌مانده و توان",7,"operators.py","print(17 % 5)\nprint(2 ** 3)",["2","8"],"علامت % باقی‌ماندهٔ تقسیم را می‌دهد و ** برای محاسبهٔ توان است.","۱۷ تقسیم بر ۵، باقی‌ماندهٔ ۲ دارد."]
]},
{title:"شرط‌ها: if / elif / else",topic:"تصمیم‌گیری در کد",lesson:6,scenes:[
["بررسی یک شرط",7,"conditions.py","score = 17\nif score >= 18:\n    print('عالی')\nelse:\n    print('ادامه بده')",["ادامه بده"],"if یک شرط را بررسی می‌کند و وقتی شرط درست باشد، بلوک مربوط را اجرا می‌کند.","بدنهٔ شرط با تورفتگی مشخص می‌شود."],
["چند مسیر با elif",7,"conditions.py","score = 17\nif score >= 18:\n    print('عالی')\nelif score >= 10:\n    print('قبول')\nelse:\n    print('تمرین بیشتر')",["قبول"],"با elif می‌توانی شرط بعدی را بررسی کنی؛ else مسیر پیش‌فرض است.","به محض برقرار شدن یک شرط، شاخه‌های بعدی بررسی نمی‌شوند."],
["نتیجهٔ مقایسه",7,"conditions.py","temperature = 24\nis_warm = temperature > 20\nprint(is_warm)",["True"],"عملگرهای مقایسه‌ای نتیجه‌ای منطقی تولید می‌کنند: True یا False.","برای مقایسهٔ برابری از == استفاده می‌شود، نه =."],
["انتخاب مسیر مناسب",7,"conditions.py","items = []\nif items:\n    print('داده موجود است')\nelse:\n    print('لیست خالی است')",["لیست خالی است"],"در پایتون یک لیست خالی در شرط، مقدار نادرست در نظر گرفته می‌شود.","شرط‌ها به برنامه امکان تصمیم‌گیری می‌دهند."]
]},
{title:"حلقه‌ها: for و while",topic:"تکرار هوشمند",lesson:8,scenes:[
["تکرار با for",8,"loops.py","for number in range(1, 6):\n    print(number)",["1","2","3","4","5"],"حلقهٔ for روی اعضای یک دنباله حرکت می‌کند و هر بار بدنه را اجرا می‌کند.","range(1, 6) عددهای ۱ تا ۵ را تولید می‌کند."],
["پیمایش یک فهرست",7,"loops.py","tools = ['Python', 'Linux', 'Git']\nfor tool in tools:\n    print(tool)",["Python","Linux","Git"],"می‌توانی با for اعضای یک لیست را یکی‌یکی بخوانی.","لازم نیست برای هر عضو یک print جداگانه بنویسی."],
["تکرار با while",8,"loops.py","count = 1\nwhile count <= 3:\n    print(count)\n    count += 1",["1","2","3"],"while تا زمانی اجرا می‌شود که شرط آن True باشد.","تغییر مقدارهای وابسته به شرط، جلوی حلقهٔ ناخواسته را می‌گیرد."],
["توقف حلقه با break",7,"loops.py","for number in range(1, 6):\n    if number == 4:\n        break\n    print(number)",["1","2","3"],"دستور break حلقه را همان لحظه متوقف می‌کند.","از break برای خروج زودهنگام از حلقه استفاده کن."]
]},
{title:"توابع و جمع‌بندی",topic:"ساخت برنامهٔ کوچک",lesson:10,scenes:[
["تعریف تابع",7,"functions.py","def greet(name):\n    print(f'سلام {name}')\n\ngreet('سیاوش')",["سلام سیاوش"],"تابع یک بخش نام‌گذاری‌شده از کد است که می‌توانی بارها از آن استفاده کنی.","def برای تعریف تابع به کار می‌رود."],
["پارامتر و return",8,"functions.py","def add(a, b):\n    return a + b\n\nprint(add(2, 3))",["5"],"پارامترها ورودی تابع‌اند و return نتیجه را به فراخواننده برمی‌گرداند.","return با print فرق دارد؛ مقدار را برای ادامهٔ محاسبه تحویل می‌دهد."],
["تابع محاسبهٔ جمع",7,"project.py","def calculate_total(price, count):\n    return price * count\n\nprint(calculate_total(125, 3))",["375"],"با ترکیب پارامترها و return می‌توانی منطق تکراری را در یک تابع نگه داری.","نام تابع بهتر است هدف آن را روشن کند."],
["جمع‌بندی: از کد تا خروجی",8,"project.py","tasks = ['یادگیری', 'تمرین', 'ساختن']\nfor task in tasks:\n    print('✓', task)",["✓ یادگیری","✓ تمرین","✓ ساختن"],"چند مفهوم پایه را کنار هم گذاشتی؛ قدم بعدی ساخت یک پروژهٔ کوچک و قابل آزمایش است.","مفاهیم را با نوشتن و اجرای کد تثبیت کن."]
]}
];
const scenes=[];
let duration=0;
chapters.forEach((chapter,ci)=>{
 chapter.start=duration;chapter.duration=0;
 chapter.scenes.forEach((item,si)=>{
  const scene={title:item[0],duration:item[1],filename:item[2],code:item[3],output:item[4],caption:item[5],note:item[6],chapterIndex:ci,sceneIndex:si,start:duration};
  duration+=scene.duration;chapter.duration+=scene.duration;scenes.push(scene);
 });
});
if(chapters.length!==6||scenes.length!==24||duration!==175)throw new Error("Python visual lesson timeline is invalid.");
const playButton=$("#pythonScenePlay"),timeline=$("#pythonSceneTimeline"),codeRoot=$("#pythonSceneCode"),terminalRoot=$("#pythonSceneTerminal"),captionRoot=$("#pythonSceneCaption"),noteRoot=$("#pythonSceneNote"),chapterList=$("#pythonSceneChapterList"),speedButton=$("#pythonSceneSpeed"),captionsButton=$("#pythonSceneCaptions"),statusRoot=$("#pythonSceneStatus");
const reducedMotion=Boolean(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
const speeds=[1,1.25,1.5,2],digits=new Intl.NumberFormat("fa-IR"),fa=value=>digits.format(value);
let speedIndex=0,currentTime=0,playing=false,frameId=0,lastFrame=0,activeScene=-1,lastChars=-1,lastOutput=-1,lastCaption="",lastNote="";
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const formatTime=value=>{const n=Math.floor(Math.max(0,value));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");};
function sceneAt(time){
 for(let i=0;i<scenes.length;i++){const scene=scenes[i];if(time<scene.start+scene.duration||i===scenes.length-1)return{scene,index:i,elapsed:clamp(time-scene.start,0,scene.duration)};}
 const scene=scenes[scenes.length-1];return{scene,index:scenes.length-1,elapsed:scene.duration};
}
function highlight(parent,source){
 const pattern=/(#[^\n]*|'[^']*'|"[^"]*"|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d+)?\b|[=+*%<>-])/g;
 let offset=0,match;
 while((match=pattern.exec(source))){
  if(match.index>offset)parent.append(document.createTextNode(source.slice(offset,match.index)));
  const token=match[0],span=document.createElement("span");
  if(token.startsWith("#"))span.className="scene-token-comment";
  else if(token.startsWith("'")||token.startsWith('"'))span.className="scene-token-string";
  else if(/^(def|if|elif|else|for|in|while|break|continue|return|True|False|and|or|not)$/.test(token))span.className="scene-token-keyword";
  else if(/^(print|input|range|len|type|int|float|str|bool)$/.test(token))span.className="scene-token-builtin";
  else if(/^\d/.test(token))span.className="scene-token-number";
  else if(/^[A-Za-z_]/.test(token))span.className="scene-token-name";
  else span.className="scene-token-operator";
  span.textContent=token;parent.append(span);offset=match.index+token.length;
 }
 if(offset<source.length)parent.append(document.createTextNode(source.slice(offset)));
}
function renderCode(scene,elapsed){
 const count=Math.floor(scene.code.length*(reducedMotion?1:clamp(elapsed/(scene.duration*.72),0,1)));
 if(count===lastChars)return;lastChars=count;codeRoot.replaceChildren();
 scene.code.slice(0,count).split("\n").forEach((line,index,lines)=>{
  const row=document.createElement("div");row.className="scene-code-line"+(index===lines.length-1&&count<scene.code.length?" is-active":"");
  const number=document.createElement("span");number.className="scene-line-number";number.textContent=String(index+1).padStart(2,"0");
  const text=document.createElement("span");text.className="scene-line-text";highlight(text,line);row.append(number,text);
  if(index===lines.length-1&&count<scene.code.length&&!reducedMotion){const caret=document.createElement("span");caret.className="scene-caret";caret.setAttribute("aria-hidden","true");row.append(caret);}
  codeRoot.append(row);
 });
}
function renderTerminal(scene,elapsed){
 const threshold=scene.duration*.74,progress=elapsed<threshold?0:clamp((elapsed-threshold)/(scene.duration-threshold),0,1);
 const count=progress===0?0:Math.min(scene.output.length,Math.max(1,Math.ceil(progress*scene.output.length)));
 if(count===lastOutput)return;lastOutput=count;terminalRoot.replaceChildren();
 const command=document.createElement("div");command.className="scene-terminal-command";command.textContent="$ python "+scene.filename;terminalRoot.append(command);
 if(!count){const hint=document.createElement("div");hint.className="scene-terminal-hint";hint.textContent="پس از نمایش کد، خروجی نمونه ظاهر می‌شود…";terminalRoot.append(hint);return;}
 scene.output.slice(0,count).forEach(value=>{const line=document.createElement("div");line.className="scene-terminal-output";line.textContent=value;terminalRoot.append(line);});
}
function buildChapters(){
 chapterList.replaceChildren();
 chapters.forEach((chapter,index)=>{
  const item=document.createElement("li"),button=document.createElement("button");button.type="button";button.className="scene-chapter-button";button.dataset.chapterIndex=String(index);
  button.setAttribute("aria-label","نمایش فصل "+fa(index+1)+": "+chapter.title);
  const number=document.createElement("span");number.className="scene-chapter-number";number.textContent=fa(index+1);
  const copy=document.createElement("span");copy.className="scene-chapter-content";
  const title=document.createElement("strong");title.textContent=chapter.title;
  const meta=document.createElement("small");meta.textContent=fa(4)+" صحنه · "+formatTime(chapter.duration);
  copy.append(title,meta);
  const marker=document.createElement("span");marker.className="scene-chapter-marker";marker.setAttribute("aria-hidden","true");marker.textContent="›";
  button.append(number,copy,marker);item.append(button);chapterList.append(item);
 });
}
function updateChapter(index){
 chapterList.querySelectorAll("[data-chapter-index]").forEach(button=>{
  const active=Number(button.dataset.chapterIndex)===index;button.classList.toggle("is-active",active);
  if(active)button.setAttribute("aria-current","step");else button.removeAttribute("aria-current");
 });
}
function updateControls(){
 playButton.textContent=playing?"Ⅱ":"▶";playButton.setAttribute("aria-label",playing?"توقف پخش":"پخش");playButton.setAttribute("aria-pressed",String(playing));playButton.title=playing?"توقف پخش":"شروع پخش";
 speedButton.textContent=speeds[speedIndex]+"x";captionsButton.setAttribute("aria-pressed",String(!player.classList.contains("captions-hidden")));
 captionsButton.textContent=player.classList.contains("captions-hidden")?"CC خاموش":"CC";
 $("#pythonSceneCurrentTime").textContent=formatTime(currentTime);$("#pythonSceneTotalTime").textContent=formatTime(duration);
 timeline.value=String(Math.round(currentTime*10));timeline.setAttribute("aria-valuetext",formatTime(currentTime)+" از "+formatTime(duration));
}
function render(){
 const current=sceneAt(currentTime),scene=current.scene,chapter=chapters[scene.chapterIndex];
 if(current.index!==activeScene){
  activeScene=current.index;lastChars=-1;lastOutput=-1;
  $("#pythonSceneChapterTitle").textContent="فصل "+fa(scene.chapterIndex+1)+" از ۶ · "+chapter.title;
  $("#pythonSceneTopic").textContent=chapter.topic;$("#pythonSceneSceneCount").textContent="صحنه "+fa(scene.sceneIndex+1)+" / ۴";
  $("#pythonSceneFilename").textContent=scene.filename;$("#pythonSceneSceneTitle").textContent=scene.title;updateChapter(scene.chapterIndex);
 }
 if(scene.caption!==lastCaption){captionRoot.textContent=scene.caption;lastCaption=scene.caption;}
 if(scene.note!==lastNote){noteRoot.textContent=scene.note;lastNote=scene.note;}
 renderCode(scene,current.elapsed);renderTerminal(scene,current.elapsed);updateControls();
}
function setTime(value){currentTime=clamp(Number(value)||0,0,duration);render();}
function pause(message){playing=false;if(frameId)cancelAnimationFrame(frameId);frameId=0;updateControls();if(message)statusRoot.textContent=message;}
function tick(now){
 if(!playing)return;const delta=Math.min(.2,Math.max(0,(now-lastFrame)/1000));lastFrame=now;
 currentTime=Math.min(duration,currentTime+delta*speeds[speedIndex]);render();
 if(currentTime>=duration){pause("این مرور آموزشی به پایان رسید.");return;}
 frameId=requestAnimationFrame(tick);
}
function play(){
 if(playing)return;if(currentTime>=duration)setTime(0);playing=true;lastFrame=performance.now();updateControls();
 statusRoot.textContent="در حال پخش؛ خروجی ترمینال، نمونهٔ آموزشی است و از اجرای واقعی کد به دست نمی‌آید.";
 frameId=requestAnimationFrame(tick);
}
function selectChapter(index,button){
 const chapter=chapters[index];if(!chapter)return;setTime(chapter.start);
 const lessonButton=document.querySelector('#lessonList button[data-i="'+chapter.lesson+'"]');if(lessonButton)lessonButton.click();
 if(button)button.focus({preventScroll:true});statusRoot.textContent="فصل "+fa(index+1)+" انتخاب شد؛ درس متناظر هم باز شد.";
}
buildChapters();render();
playButton.addEventListener("click",()=>{if(playing)pause("پخش متوقف شد.");else play();});
$("#pythonSceneBack").addEventListener("click",()=>setTime(currentTime-5));
$("#pythonSceneForward").addEventListener("click",()=>setTime(currentTime+5));
timeline.addEventListener("input",()=>setTime(Number(timeline.value)/10));
speedButton.addEventListener("click",()=>{speedIndex=(speedIndex+1)%speeds.length;updateControls();statusRoot.textContent="سرعت پخش: "+speeds[speedIndex]+" برابر.";});
captionsButton.addEventListener("click",()=>{player.classList.toggle("captions-hidden");updateControls();});
$("#pythonSceneFullscreen").addEventListener("click",async()=>{
 try{if(document.fullscreenElement===player)await document.exitFullscreen();else if(player.requestFullscreen)await player.requestFullscreen();else statusRoot.textContent="تمام‌صفحه در این مرورگر پشتیبانی نمی‌شود.";}
 catch{statusRoot.textContent="مرورگر اجازهٔ ورود به حالت تمام‌صفحه را نداد.";}
});
chapterList.addEventListener("click",event=>{const button=event.target.closest("[data-chapter-index]");if(button)selectChapter(Number(button.dataset.chapterIndex),button);});
player.addEventListener("keydown",event=>{
 if(event.target!==player)return;
 if(event.code==="Space"){event.preventDefault();if(playing)pause("پخش متوقف شد.");else play();}
 else if(event.code==="ArrowLeft"){event.preventDefault();setTime(currentTime-5);}
 else if(event.code==="ArrowRight"){event.preventDefault();setTime(currentTime+5);}
});
document.addEventListener("fullscreenchange",()=>{
 const active=document.fullscreenElement===player,button=$("#pythonSceneFullscreen");
 button.textContent=active?"خروج از تمام‌صفحه":"تمام‌صفحه";button.setAttribute("aria-label",active?"خروج از تمام‌صفحه":"تمام‌صفحه");
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing)pause("با پنهان‌شدن برگه، پخش متوقف شد.");});
})();