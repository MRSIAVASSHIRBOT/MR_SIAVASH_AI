(() => {
  "use strict";
  const API = "https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1";
  const $ = selector => document.querySelector(selector);
  const TYPE_LABELS = {
    lesson: "درس آموزشی",
    article: "مقاله",
    "research-note": "یادداشت پژوهشی",
    "project-showcase": "معرفی پروژه",
    "tool-guide": "راهنمای ابزار"
  };
  function contentTypeLabel(item) {
    const contentType = typeof item?.content_type === "string" ? item.content_type : item?.type;
    return TYPE_LABELS[contentType] || "محتوا";
  }

  let cursor = null;
  let loading = false;
  const root = $("#contentList");
  const status = $("#contentStatus");
  const empty = $("#contentEmpty");
  const loadMore = $("#contentLoadMore");

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  async function api(path) {
    const response = await fetch(API + path, {
      method: "GET",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000)
    });
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok) throw new Error(payload.error?.message || "دریافت محتوا ناموفق بود.");
    return payload;
  }

  function appendCard(item) {
    const card = element("article", "content-card");
    const type = element("span", "content-type", contentTypeLabel(item));
    const title = element("h2", "", item.title);
    const summary = element("p", "", item.summary);
    const tags = element("div", "content-tags");
    for (const tag of Array.isArray(item.tags) ? item.tags.slice(0, 10) : []) {
      tags.append(element("span", "content-tag", tag));
    }
    const link = element("a", "content-card-link", "مطالعه محتوا ←");
    link.href = "./content.html?slug=" + encodeURIComponent(item.slug);
    card.append(type, title, summary, tags, link);
    root.append(card);
  }

  async function load({ append = false } = {}) {
    if (loading) return;
    loading = true;
    if (!append) {
      cursor = null;
      root.replaceChildren();
      loadMore.hidden = true;
    }
    const params = new URLSearchParams({ limit: "30" });
    const query = $("#contentSearch").value.trim().slice(0, 100);
    const type = $("#contentType").value;
    if (query) params.set("q", query);
    if (type) params.set("type", type);
    if (append && cursor) params.set("cursor", cursor);
    status.textContent = "در حال دریافت محتوا...";
    try {
      const data = await api("/content?" + params.toString());
      const items = Array.isArray(data.items) ? data.items : [];
      for (const item of items) appendCard(item);
      cursor = data.next_cursor || null;
      loadMore.hidden = !data.has_more;
      empty.hidden = root.children.length !== 0;
      status.textContent = data.count + " مورد در این صفحه";
      if (!items.length && !append) empty.hidden = false;
    } catch (error) {
      status.textContent = error.message || "محتوا در دسترس نیست.";
      if (!root.children.length) empty.hidden = false;
    } finally {
      loading = false;
    }
  }

  async function loadDetail(slug) {
    $("#contentLibrary").hidden = true;
    $("#contentArticle").hidden = false;
    status.textContent = "در حال دریافت محتوا...";
    try {
      const data = await api("/content/" + encodeURIComponent(slug));
      const item = data.item;
      $("#contentArticleType").textContent = contentTypeLabel(item);
      $("#contentArticleTitle").textContent = item.title;
      $("#contentArticleSummary").textContent = item.summary;
      $("#contentArticleMeta").textContent = "آخرین به‌روزرسانی: " +
        (Number.isFinite(Date.parse(item.updated_at)) ? new Date(item.updated_at).toLocaleDateString("fa-IR") : "نامشخص");
      // Content is intentionally rendered as plain text; untrusted markup is never interpreted.
      $("#contentArticleBody").textContent = item.body;
      const refs = $("#contentReferenceList");
      refs.replaceChildren();
      const references = Array.isArray(item.references) ? item.references : [];
      for (const value of references.slice(0, 5)) {
        try {
          const url = new URL(value);
          if (url.protocol !== "https:" || url.username || url.password) continue;
          const link = element("a", "", url.href);
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer nofollow";
          const listItem = element("li", "", "");
          listItem.append(link);
          refs.append(listItem);
        } catch {}
      }
      $("#contentReferences").hidden = refs.children.length === 0;
    } catch (error) {
      $("#contentArticleTitle").textContent = "محتوا در دسترس نیست";
      $("#contentArticleSummary").textContent = error.message || "ممکن است محتوا حذف یا بایگانی شده باشد.";
      $("#contentArticleBody").textContent = "";
      $("#contentReferences").hidden = true;
    }
  }

  $("#contentSearchButton").addEventListener("click", () => load());
  $("#contentSearch").addEventListener("keydown", event => {
    if (event.key === "Enter") load();
  });
  $("#contentType").addEventListener("change", () => load());
  loadMore.addEventListener("click", () => load({ append: true }));
  const slug = new URLSearchParams(location.search).get("slug");
  if (slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 100) {
    loadDetail(slug);
  } else {
    load();
  }
})();