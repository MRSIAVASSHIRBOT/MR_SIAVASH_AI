import { buildAcademyDraftPreview, filterAcademyDrafts, normalizeAcademyDraft } from "./academy-content-studio-core.mjs";

(() => {
  "use strict";
  const KEY = "mr-siavash-ai.academy.content-drafts.v1";
  const COURSES = new Set(["html","css","javascript","git","linux","web-security"]);
  const STATUS_LABELS = { draft: "پیش‌نویس", review: "در انتظار بازبینی", approved: "تأییدشده برای انتشار" };
  const $ = selector => document.querySelector(selector);
  const form = $("#academyDraftForm"), list = $("#academyDraftList"), status = $("#academyDraftStatus");
  const preview = $("#academyDraftPreview"), previewStatus = $("#academyDraftPreviewStatus");
  let drafts = readDrafts(), selectedId = null;
  function cleanText(value, max) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
  function validate(item) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const candidate = { ...item, id: typeof item.id === "string" ? item.id : crypto.randomUUID() };
    const normalized = normalizeAcademyDraft(candidate);
    if (!normalized || (normalized.type === "lesson" && !COURSES.has(normalized.course))) return null;
    return normalized;
  }
  function updateCourseField() {
    const lesson = $("#academyDraftType").value === "lesson";
    $("#academyDraftCourse").disabled = !lesson;
    $("#academyDraftCourse").required = lesson;
  }
  function readDrafts() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(parsed) ? parsed.slice(0, 100).map(validate).filter(Boolean) : [];
    } catch { return []; }
  }
  // Persist a candidate snapshot before replacing in-memory state. Failed writes
  // leave the last known-good draft list untouched and never report success.
  function persist(nextDrafts = drafts) {
    try { localStorage.setItem(KEY, JSON.stringify(nextDrafts)); return true; }
    catch { status.textContent = "ذخیره محلی ناموفق بود؛ فضای ذخیره‌سازی مرورگر را بررسی کن."; return false; }
  }
  function el(tag, cls, value) { const node = document.createElement(tag); if (cls) node.className = cls; if (value !== undefined) node.textContent = value; return node; }
  function renderPreview() {
    if (!preview || !previewStatus) return;
    const model = buildAcademyDraftPreview({
      type: $("#academyDraftType").value,
      course: $("#academyDraftCourse").value,
      status: $("#academyDraftStatusField").value,
      title: $("#academyDraftTitle").value,
      objective: $("#academyDraftObjective").value,
      content: $("#academyDraftContent").value,
      exercise: $("#academyDraftExercise").value,
      criteria: $("#academyDraftCriteria").value.split("\n"),
      tags: $("#academyDraftTags").value,
      references: $("#academyDraftReferences").value
    });
    preview.replaceChildren();
    preview.append(el("p", "academy-draft-preview-course", model.typeLabel + " · " + model.courseLabel));
    preview.append(el("p", "academy-content-caption", "وضعیت: " + model.statusLabel));
    if (model.title) preview.append(el("h4", "academy-draft-preview-title", model.title));
    const sections = [
      ["هدف یادگیری", model.objective],
      ["محتوای آموزشی", model.content],
      ["تمرین یا پروژه", model.exercise]
    ];
    for (const [heading, value] of sections) {
      if (!value) continue;
      const section = el("section", "academy-draft-preview-section");
      section.append(el("h5", "", heading), el("p", "", value));
      preview.append(section);
    }
    if (model.criteria.length) {
      const section = el("section", "academy-draft-preview-section");
      section.append(el("h5", "", "معیارهای ارزیابی"));
      const list = el("ul", "academy-draft-preview-criteria");
      for (const criterion of model.criteria) list.append(el("li", "", criterion));
      section.append(list);
      preview.append(section);
    }
    if (model.tags.length) preview.append(el("p", "academy-content-caption", "برچسب‌ها: " + model.tags.join("، ")));
    if (model.references.length) {
      const section = el("section", "academy-draft-preview-section");
      section.append(el("h5", "", "منابع و شواهد"));
      for (const reference of model.references) {
        const link = el("a", "", reference);
        link.href = reference;
        link.target = "_blank";
        link.rel = "noopener noreferrer nofollow";
        section.append(link);
      }
      preview.append(section);
    }
    if (!model.title && !model.objective && !model.content && !model.exercise && !model.criteria.length) {
      preview.append(el("p", "academy-content-caption", "هنوز محتوایی برای پیش‌نمایش وارد نشده است."));
    }
    previewStatus.textContent = model.valid
      ? "پیش‌نمایش کامل است؛ پیش‌نویس آمادهٔ ذخیره و بازبینی است."
      : "برای تکمیل پیش‌نویس این موارد را بررسی کن: " + model.errors.join("، ");
  }
  function render() {
    list.replaceChildren();
    renderPreview();
    const visibleDrafts = filterAcademyDrafts(drafts, {
      query: $("#academyDraftSearch").value,
      type: $("#academyDraftFilterType").value,
      status: $("#academyDraftFilterStatus").value
    });
    const filterStatus = $("#academyDraftFilterSummary");
    filterStatus.textContent = visibleDrafts.length.toLocaleString("fa-IR") + " از " +
      drafts.length.toLocaleString("fa-IR") + " پیش‌نویس نمایش داده می‌شود.";
    if (!drafts.length) {
      list.append(el("p","academy-content-caption","هنوز پیش‌نویسی ثبت نشده است."));
      return;
    }
    if (!visibleDrafts.length) {
      list.append(el("p","academy-content-caption","پیش‌نویسی با این عبارت و فیلترها پیدا نشد."));
      return;
    }
    for (const draft of visibleDrafts) {
      const row = el("div","academy-draft-row");
      const open = el("button","academy-draft-open",draft.title);
      open.type = "button";
      open.setAttribute("aria-pressed",String(draft.id===selectedId));
      open.addEventListener("click",()=>loadDraft(draft.id));
      const remove = el("button","academy-draft-remove","حذف");
      remove.type = "button";
      remove.addEventListener("click",()=>removeDraft(draft.id));
      row.append(open, el("small", "academy-content-caption", STATUS_LABELS[draft.status] || STATUS_LABELS.draft), remove);
      list.append(row);
    }
  }
  function loadDraft(id) {
    const draft = drafts.find(x=>x.id===id); if (!draft) return;
    selectedId=id; $("#academyDraftType").value=draft.type || "lesson"; $("#academyDraftCourse").value=draft.course || "";
    $("#academyDraftStatusField").value=draft.status || "draft"; $("#academyDraftTitle").value=draft.title;
    $("#academyDraftObjective").value=draft.objective; $("#academyDraftContent").value=draft.content;
    $("#academyDraftExercise").value=draft.exercise; $("#academyDraftCriteria").value=draft.criteria.join("\n");
    $("#academyDraftTags").value=(draft.tags || []).join(", "); $("#academyDraftReferences").value=(draft.references || []).join("\n");
    updateCourseField();
    status.textContent="پیش‌نویس برای ویرایش بارگذاری شد."; render();
  }
  function clearForm() { selectedId=null; form.reset(); updateCourseField(); status.textContent="فرم برای پیش‌نویس جدید آماده است."; render(); }
  function removeDraft(id) {
    const nextDrafts = drafts.filter(x=>x.id!==id);
    if (!persist(nextDrafts)) return;
    drafts = nextDrafts;
    if(selectedId===id) clearForm();
    render(); status.textContent="پیش‌نویس از حافظه محلی حذف شد.";
  }
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const item=validate({id:selectedId||crypto.randomUUID(),type:$("#academyDraftType").value,course:$("#academyDraftCourse").value,
      status:$("#academyDraftStatusField").value,title:$("#academyDraftTitle").value,objective:$("#academyDraftObjective").value,
      content:$("#academyDraftContent").value,exercise:$("#academyDraftExercise").value,
      criteria:$("#academyDraftCriteria").value.split("\n"),tags:$("#academyDraftTags").value.split(/[,،;؛\r\n]+/),
      references:$("#academyDraftReferences").value.split("\n"),updatedAt:new Date().toISOString()});
    if(!item){status.textContent="مسیر، عنوان، هدف و محتوای آموزشی معتبر لازم است.";return;}
    const index=drafts.findIndex(x=>x.id===item.id);
    const nextDrafts = drafts.slice();
    if(index<0&&drafts.length>=100){status.textContent="سقف ۱۰۰ پیش‌نویس پر شده است؛ ابتدا موردی را خروجی بگیر یا حذف کن.";return;}
    if(index>=0)nextDrafts[index]=item;else nextDrafts.unshift(item);
    if (!persist(nextDrafts)) return;
    drafts = nextDrafts;
    selectedId=item.id; render(); status.textContent="پیش‌نویس در همین مرورگر ذخیره شد؛ هنوز منتشر نشده است.";
  });
  form.addEventListener("input", renderPreview);
  form.addEventListener("change", renderPreview);
  $("#academyDraftType").addEventListener("change", () => { updateCourseField(); renderPreview(); });
  $("#academyDraftNew").addEventListener("click",clearForm);
  $("#academyDraftSearch").addEventListener("input",render);
  $("#academyDraftFilterType").addEventListener("change",render);
  $("#academyDraftFilterStatus").addEventListener("change",render);
  $("#academyDraftClearFilters").addEventListener("click",()=>{
    $("#academyDraftSearch").value="";
    $("#academyDraftFilterType").value="all";
    $("#academyDraftFilterStatus").value="all";
    render();
    status.textContent="فیلترهای فهرست پاک شدند.";
  });
  $("#academyDraftExport").addEventListener("click",()=>{
    const blob=new Blob([JSON.stringify({schema:"mr-siavash-ai-academy-drafts",version:2,exportedAt:new Date().toISOString(),drafts},null,2)],{type:"application/json;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=el("a");a.href=url;a.download="mr-siavash-ai-academy-drafts.json";a.click();URL.revokeObjectURL(url);
  });
  $("#academyDraftImport").addEventListener("change",async event=>{
    const file=event.target.files?.[0]; if(!file)return;
    if(file.size>1024*1024){status.textContent="حجم فایل باید کمتر از ۱ مگابایت باشد.";event.target.value="";return;}
    try{
      const parsed=JSON.parse(await file.text());
      if(parsed?.schema!=="mr-siavash-ai-academy-drafts"||![1,2].includes(parsed.version)||!Array.isArray(parsed.drafts)||parsed.drafts.length>100)throw new Error("ساختار فایل معتبر نیست یا بیش از ۱۰۰ پیش‌نویس دارد.");
      const incoming=parsed.drafts.map(validate);
      if(incoming.some(item=>!item))throw new Error("فایل شامل پیش‌نویس نامعتبر است؛ هیچ تغییری اعمال نشد.");
      const merged=new Map(drafts.map(x=>[x.id,x]));
      for(const item of incoming)merged.set(item.id,item);
      if (merged.size > 100) { status.textContent = "سقف ۱۰۰ پیش‌نویس پر است؛ بخشی از موارد فعلی را خروجی بگیر یا حذف کن و دوباره وارد کن."; return; }
      const nextDrafts = [...merged.values()];
      if (!persist(nextDrafts)) return;
      drafts = nextDrafts;
      render();status.textContent=incoming.length+" پیش‌نویس معتبر وارد شد.";
    }catch(error){status.textContent=error?.message==="فایل شامل پیش‌نویس نامعتبر است؛ هیچ تغییری اعمال نشد."?error.message:"فایل JSON قابل‌خواندن یا مطابق قالب آکادمی نیست."; }
    finally{event.target.value="";}
  });
  updateCourseField();
  render();
})();