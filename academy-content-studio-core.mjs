const COURSE_LABELS = Object.freeze({
  html: "HTML",
  css: "CSS",
  javascript: "JavaScript",
  git: "Git",
  linux: "Linux",
  "web-security": "امنیت وب دفاعی"
});

const CONTENT_TYPES = Object.freeze({
  lesson: "درس آموزشی",
  article: "مقاله",
  "research-note": "یادداشت پژوهشی",
  "project-showcase": "معرفی پروژه",
  "tool-guide": "راهنمای ابزار"
});
const CONTENT_STATUSES = Object.freeze({
  draft: "پیش‌نویس",
  review: "در انتظار بازبینی",
  approved: "تأییدشده برای انتشار"
});
const MAX_TAGS = 10;
const MAX_REFERENCES = 5;

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function uniqueTags(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const tags = [];
  for (const raw of value.slice(0, 40)) {
    const tag = cleanText(raw, 40).replace(/\s+/g, " ");
    const key = tag.toLocaleLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= MAX_TAGS) break;
  }
  return tags;
}

function safeReferences(value) {
  if (!Array.isArray(value)) return [];
  const references = [];
  for (const raw of value.slice(0, 20)) {
    const candidate = cleanText(raw, 2048);
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" || !url.hostname || url.username || url.password) continue;
      if (!references.includes(url.href)) references.push(url.href);
    } catch {}
    if (references.length >= MAX_REFERENCES) break;
  }
  return references;
}

export function normalizeAcademyDraft(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const type = input.type === undefined
    ? "lesson"
    : Object.hasOwn(CONTENT_TYPES, input.type) ? input.type : "";
  if (!type) return null;
  const course = type === "lesson" && typeof input.course === "string" && Object.hasOwn(COURSE_LABELS, input.course)
    ? input.course
    : "";
  const title = cleanText(input.title, 120);
  const objective = cleanText(input.objective, 1000);
  const content = cleanText(input.content, 8000);
  if (!title || !objective || !content || (type === "lesson" && !course)) return null;

  const id = typeof input.id === "string" && /^[a-f0-9-]{16,64}$/i.test(input.id)
    ? input.id
    : "";
  if (!id) return null;

  const status = Object.hasOwn(CONTENT_STATUSES, input.status) ? input.status : "draft";
  const updatedAt = typeof input.updatedAt === "string" && Number.isFinite(Date.parse(input.updatedAt))
    ? input.updatedAt
    : new Date().toISOString();

  return {
    id,
    type,
    course,
    status,
    title,
    objective,
    content,
    exercise: cleanText(input.exercise, 2000),
    criteria: Array.isArray(input.criteria)
      ? input.criteria.slice(0, 20).map(value => cleanText(value, 200)).filter(Boolean)
      : [],
    tags: uniqueTags(input.tags),
    references: safeReferences(input.references),
    updatedAt
  };
}

export function buildAcademyDraftPreview(input) {
  const source = input && typeof input === "object" ? input : {};
  const type = Object.hasOwn(CONTENT_TYPES, source.type) ? source.type : "lesson";
  const course = type === "lesson" && typeof source.course === "string" ? source.course : "";
  const title = cleanText(source.title, 120);
  const objective = cleanText(source.objective, 1000);
  const content = cleanText(source.content, 8000);
  const exercise = cleanText(source.exercise, 2000);
  const criteria = Array.isArray(source.criteria)
    ? source.criteria.slice(0, 20).map(value => cleanText(value, 200)).filter(Boolean)
    : [];
  const tags = uniqueTags(Array.isArray(source.tags) ? source.tags : String(source.tags || "").split(/[,،;؛\r\n]+/));
  const references = safeReferences(Array.isArray(source.references) ? source.references : String(source.references || "").split("\n"));
  const errors = [];
  if (type === "lesson" && !Object.hasOwn(COURSE_LABELS, course)) errors.push("مسیر آموزشی");
  if (!title) errors.push("عنوان");
  if (!objective) errors.push("هدف یادگیری یا چکیده");
  if (!content) errors.push("محتوا");
  return {
    type,
    typeLabel: CONTENT_TYPES[type],
    course,
    courseLabel: COURSE_LABELS[course] || (type === "lesson" ? "مسیر انتخاب نشده" : "محتوای مستقل"),
    status: Object.hasOwn(CONTENT_STATUSES, source.status) ? source.status : "draft",
    statusLabel: CONTENT_STATUSES[Object.hasOwn(CONTENT_STATUSES, source.status) ? source.status : "draft"],
    title,
    objective,
    content,
    exercise,
    criteria,
    tags,
    references,
    errors,
    valid: errors.length === 0
  };
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLocaleLowerCase("fa")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/\u200c/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function filterAcademyDrafts(items, { query = "", type = "all", status = "all" } = {}) {
  if (!Array.isArray(items)) return [];
  const normalizedQuery = normalizeSearchText(query);
  return items.filter(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    if (type !== "all" && item.type !== type) return false;
    if (status !== "all" && item.status !== status) return false;
    if (!normalizedQuery) return true;
    const searchable = normalizeSearchText([
      item.title,
      item.objective,
      item.content,
      item.exercise,
      ...(Array.isArray(item.tags) ? item.tags : [])
    ].join(" "));
    return searchable.includes(normalizedQuery);
  });
}

export const academyContentLimits = Object.freeze({
  tags: MAX_TAGS,
  references: MAX_REFERENCES,
  contentTypes: Object.freeze(Object.keys(CONTENT_TYPES)),
  statuses: Object.freeze(Object.keys(CONTENT_STATUSES))
});
