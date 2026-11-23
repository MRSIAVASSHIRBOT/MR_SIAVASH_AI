import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { academyContentLimits, buildAcademyDraftPreview, filterAcademyDrafts, normalizeAcademyDraft } from "../academy-content-studio-core.mjs";

const html = await readFile(new URL("../academy-content-studio.html", import.meta.url), "utf8");
const js = await readFile(new URL("../academy-content-studio.js", import.meta.url), "utf8");
const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("lesson draft preview validates required fields and bounded rubric entries", () => {
  const model = buildAcademyDraftPreview({
    course: "javascript",
    title: "  متغیرها  ",
    objective: "شناخت متغیر",
    content: "محتوای درس",
    exercise: "تمرین",
    criteria: [" معیار اول ", ...Array.from({ length: 25 }, (_, i) => "معیار " + (i + 2))]
  });
  assert.equal(model.valid, true);
  assert.equal(model.courseLabel, "JavaScript");
  assert.equal(model.title, "متغیرها");
  assert.equal(model.criteria.length, 20);
  assert.equal(model.errors.length, 0);
});

test("preview model keeps untrusted markup as plain text and rejects incomplete drafts", () => {
  const unsafe = "<img src=x onerror=alert(1)>";
  const model = buildAcademyDraftPreview({
    course: "html",
    title: "درس امن",
    objective: "هدف",
    content: unsafe
  });
  assert.equal(model.content, unsafe);
  assert.equal(model.valid, true);
  const incomplete = buildAcademyDraftPreview({ course: "unknown", title: " ", objective: "", content: "" });
  assert.equal(incomplete.valid, false);
  assert.deepEqual(incomplete.errors, ["مسیر آموزشی", "عنوان", "هدف یا چکیده", "محتوا"]);
});

test("content studio renders previews with text nodes and exposes accessible validation status", () => {
  assert.match(html, /id="academyDraftPreview"/);
  assert.match(html, /id="academyDraftPreviewStatus".*role="status"/);
  assert.match(js, /buildAcademyDraftPreview/);
  assert.match(js, /preview\.replaceChildren\(\)/);
  assert.match(js, /textContent/);
  assert.equal(js.includes(".innerHTML ="), false);
});

test("content studio page and preview module are available in the offline shell", () => {
  assert.match(sw, /academy-content-studio-core\.mjs/);
  assert.match(sw, /new URL\("\.\/academy-content-studio\.html", scopeUrl\)/);
  assert.match(sw, /CACHE_NAME = CACHE_PREFIX \+ "v70"/);
});

test("legacy v1 lesson drafts normalize with safe draft defaults", () => {
  const normalized = normalizeAcademyDraft({
    id: "123e4567-e89b-42d3-a456-426614174000",
    course: "javascript",
    title: "مدیریت ورودی",
    objective: "اعتبارسنجی داده ورودی",
    content: "ورودی را پیش از استفاده بررسی کن.",
    updatedAt: "2026-11-20T10:00:00.000Z"
  });
  assert.equal(normalized.type, "lesson");
  assert.equal(normalized.status, "draft");
  assert.equal(normalized.course, "javascript");
  assert.deepEqual(normalized.tags, []);
  assert.deepEqual(normalized.references, []);
});

test("standalone editorial types do not require an Academy course", () => {
  for (const type of ["article", "research-note", "project-showcase", "tool-guide"]) {
    const normalized = normalizeAcademyDraft({
      id: "123e4567-e89b-42d3-a456-426614174000", type, course: "",
      title: "عنوان", objective: "چکیده", content: "محتوای اصلی"
    });
    assert.ok(normalized, type);
    assert.equal(normalized.type, type);
    assert.equal(normalized.course, "");
  }
});

test("invalid content types, lesson courses and required content are rejected", () => {
  const base = {
    id: "123e4567-e89b-42d3-a456-426614174000",
    course: "javascript", title: "عنوان", objective: "هدف", content: "محتوا"
  };
  assert.equal(normalizeAcademyDraft({ ...base, type: "automation" }), null);
  assert.equal(normalizeAcademyDraft({ ...base, course: "unknown" }), null);
  assert.equal(normalizeAcademyDraft({ ...base, title: " " }), null);
  assert.equal(normalizeAcademyDraft({ ...base, objective: "" }), null);
  assert.equal(normalizeAcademyDraft({ ...base, content: "" }), null);
  assert.equal(normalizeAcademyDraft({ ...base, id: "bad-id" }), null);
});

test("tags are trimmed, de-duplicated and bounded", () => {
  const normalized = normalizeAcademyDraft({
    id: "123e4567-e89b-42d3-a456-426614174000", course: "git",
    title: "عنوان", objective: "هدف", content: "محتوا",
    tags: [" AI ", "ai", "امنیت", "یادگیری", "", ...Array.from({ length: 15 }, (_, i) => "tag-" + i)]
  });
  assert.equal(normalized.tags[0], "AI");
  assert.equal(normalized.tags.filter(tag => tag.toLowerCase() === "ai").length, 1);
  assert.ok(normalized.tags.length <= academyContentLimits.tags);
  assert.ok(normalized.tags.every(tag => tag.length <= 40));
});

test("references accept only unique HTTPS URLs without embedded credentials", () => {
  const normalized = normalizeAcademyDraft({
    id: "123e4567-e89b-42d3-a456-426614174000", course: "git",
    title: "عنوان", objective: "هدف", content: "محتوا",
    references: [
      "https://example.org/guide", "https://example.org/guide",
      "http://example.org/insecure", "javascript:alert(1)",
      "https://user:password@example.org/private", "not a URL",
      "https://docs.example.org/reference"
    ]
  });
  assert.deepEqual(normalized.references, [
    "https://example.org/guide", "https://docs.example.org/reference"
  ]);
});

test("preview exposes content type, review state, tags and sanitized references", () => {
  const preview = buildAcademyDraftPreview({
    type: "research-note", status: "review",
    title: "مقایسه روش‌ها", objective: "ثبت پرسش و دامنه بررسی",
    content: "یادداشت پژوهشی با شواهد قابل بررسی.",
    tags: "پژوهش، هوش مصنوعی، پژوهش",
    references: "https://example.org/paper\nhttp://example.org/unsafe"
  });
  assert.equal(preview.valid, true);
  assert.equal(preview.typeLabel, "یادداشت پژوهشی");
  assert.equal(preview.statusLabel, "در انتظار بازبینی");
  assert.deepEqual(preview.tags, ["پژوهش", "هوش مصنوعی"]);
  assert.deepEqual(preview.references, ["https://example.org/paper"]);
  assert.equal(preview.course, "");
});

test("content studio provides explicit metadata inputs and separates approval from publication", () => {
  assert.match(html, /id="academyDraftType"/);
  assert.match(html, /id="academyDraftStatusField"/);
  assert.match(html, /id="academyDraftTags"/);
  assert.match(html, /id="academyDraftReferences"/);
  assert.match(html, /تأییدشده برای انتشار/);
  assert.match(html, /به معنی انتشار عمومی نیست/);
  assert.match(js, /version:2/);
  assert.match(js, /\[1,2\]\.includes\(parsed\.version\)/);
  assert.match(js, /tags:\$\("#academyDraftTags"\)\.value\.split\(\/\[,،;؛\\r\\n\]\+\/\)/);
});

test("local draft discovery normalizes Persian text and composes type and status filters", () => {
  const drafts = [
    {
      id: "123e4567-e89b-42d3-a456-426614174001",
      type: "article", status: "draft", title: "آموزش هوش مصنوعی",
      objective: "آشنایی با داده", content: "پردازش داده در سامانه",
      exercise: "", tags: ["یادگیری ماشین"]
    },
    {
      id: "123e4567-e89b-42d3-a456-426614174002",
      type: "research-note", status: "review", title: "یادداشت پژوهشی",
      objective: "بررسی الگوریتم", content: "هوش مصنوعی در سامانه‌های محلی",
      exercise: "", tags: ["پژوهش"]
    },
    {
      id: "123e4567-e89b-42d3-a456-426614174003",
      type: "tool-guide", status: "approved", title: "راهنمای ابزار",
      objective: "مدیریت ابزار", content: "روش کار با ابزار",
      exercise: "", tags: ["ابزار"]
    }
  ];
  assert.equal(filterAcademyDrafts(drafts, { query: "هوش مصنوعی" }).length, 2);
  assert.equal(filterAcademyDrafts(drafts, { query: "یادداشت پژوهشی", type: "research-note", status: "review" }).length, 1);
  assert.equal(filterAcademyDrafts(drafts, { query: "هوش مصنوعی", type: "article" })[0].id, drafts[0].id);
  assert.equal(filterAcademyDrafts(drafts, { query: "مصنوعى" }).length, 2);
  assert.equal(filterAcademyDrafts(drafts, { query: "سامانه های" }).length, 1);
  assert.equal(filterAcademyDrafts(drafts, { status: "missing" }).length, 0);
  assert.deepEqual(filterAcademyDrafts(null), []);
});

test("content studio exposes accessible draft search and type/status filters", async () => {
  const html = await readFile(new URL("../academy-content-studio.html", import.meta.url), "utf8");
  const js = await readFile(new URL("../academy-content-studio.js", import.meta.url), "utf8");
  for (const id of [
    "academyDraftSearch", "academyDraftFilterType", "academyDraftFilterStatus",
    "academyDraftClearFilters", "academyDraftFilterStatus", "academyDraftFilterSummary"
  ]) assert.ok(html.includes('id="' + id + '"'), "missing filter control " + id);
  assert.match(js, /filterAcademyDrafts\(drafts/);
  assert.match(js, /parsed\.drafts\.length>100/);
  assert.match(js, /incoming\.some\(item=>!item\)/);
});

test("content studio controls use unique element IDs", async () => {
  const source = await readFile(new URL("../academy-content-studio.html", import.meta.url), "utf8");
  const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.ok(ids.length > 0, "content studio must expose stable labelled control IDs");
  assert.equal(new Set(ids).size, ids.length, "content studio must not contain duplicate IDs");
});
