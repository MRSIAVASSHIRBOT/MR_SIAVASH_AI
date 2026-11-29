(() => {
  "use strict";

  const PROJECTS = [
    {
      id: "site",
      name: "MR_SIAVASH_AI",
      repository: "MRSIAVASSHIRBOT/MR_SIAVASH_AI",
      repositoryUrl: "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI",
      workflow: "Quality checks and GitHub Pages deployment",
    },
    {
      id: "agent",
      name: "MR_SIAVASH_EL_AGENT",
      repository: "MRSIAVASSHIRBOT/MR_SIAVASH_EL_AGENT",
      repositoryUrl: "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_EL_AGENT",
      workflow: "CI",
    },
    {
      id: "hub",
      name: "MR_SIAVASH_HUB_AI",
      repository: "MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI",
      repositoryUrl: "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI",
      workflow: "CI",
    },
    {
      id: "telegram",
      name: "MR_SIAVASH_EL_AI",
      repository: "MRSIAVASSHIRBOT/MR_SIAVASH_EL_AI",
      repositoryUrl: "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_EL_AI",
      workflow: "CI",
    },
  ];
  const ALLOWED_STATUS = new Set(["queued", "in_progress", "completed", "unknown"]);
  const ALLOWED_CONCLUSIONS = new Set([
    "success", "failure", "cancelled", "skipped", "timed_out",
    "action_required", "neutral", "stale", null,
  ]);

  const $ = (selector, root = document) => root.querySelector(selector);

  function validDate(value) {
    return typeof value === "string" && Number.isFinite(Date.parse(value));
  }

  function validCommit(commit, repository) {
    if (!commit || typeof commit !== "object") return false;
    const prefix = "https://github.com/" + repository + "/commit/";
    if (
      !/^[a-f0-9]{7}$/i.test(commit.short_sha || "") ||
      !validDate(commit.committed_at) ||
      typeof commit.url !== "string" ||
      !commit.url.startsWith(prefix)
    ) return false;
    const fullSha = commit.url.slice(prefix.length);
    return /^[a-f0-9]{40}$/i.test(fullSha) &&
      fullSha.slice(0, 7).toLowerCase() === commit.short_sha.toLowerCase();
  }

  function validCi(ci, project) {
    if (!ci || typeof ci !== "object") return false;
    const prefix = "https://github.com/" + project.repository + "/actions/runs/";
    return ci.name === project.workflow &&
      ALLOWED_STATUS.has(ci.status) &&
      ALLOWED_CONCLUSIONS.has(ci.conclusion) &&
      validDate(ci.updated_at) &&
      typeof ci.url === "string" &&
      ci.url.startsWith(prefix) &&
      /^\d+$/.test(ci.url.slice(prefix.length)) &&
      /^[a-f0-9]{7}$/i.test(ci.short_sha || "") &&
      typeof ci.matches_latest_commit === "boolean";
  }

  function validProject(record, expected) {
    if (
      !record ||
      record.id !== expected.id ||
      record.name !== expected.name ||
      record.repository_url !== expected.repositoryUrl ||
      record.default_branch !== "main" ||
      !record.repository ||
      !["available", "unavailable"].includes(record.repository.state) ||
      !record.quality ||
      !["available", "unavailable"].includes(record.quality.state) ||
      !record.runtime ||
      record.runtime.state !== "not_connected" ||
      typeof record.runtime.detail !== "string" ||
      record.runtime.detail.length < 1 ||
      record.runtime.detail.length > 240
    ) return false;

    if (record.repository.state === "available") {
      if (!validCommit(record.repository.latest_commit, expected.repository)) return false;
    } else if (record.repository.latest_commit !== null) {
      return false;
    }

    if (record.quality.state === "available") {
      if (!validCi(record.quality.latest_ci, expected)) return false;
    } else if (record.quality.latest_ci !== null) {
      return false;
    }
    return true;
  }

  function validStatus(data) {
    if (
      !data ||
      data.schema !== "mr-siavash-ecosystem-public-status" ||
      data.version !== 2 ||
      !["github-public-api", "repository-fallback"].includes(data.source) ||
      !(data.generated_at === null || validDate(data.generated_at)) ||
      !Array.isArray(data.projects) ||
      data.projects.length !== PROJECTS.length
    ) return false;

    const ids = new Set(data.projects.map(item => item && item.id));
    return ids.size === PROJECTS.length &&
      PROJECTS.every(project => {
        const record = data.projects.find(item => item && item.id === project.id);
        return validProject(record, project);
      });
  }

  function formatDate(value) {
    if (!validDate(value)) return "نامشخص";
    try {
      return new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));
    } catch {
      return new Date(value).toISOString();
    }
  }

  function ciLabel(ci) {
    if (!ci) return "دادهٔ CI در دسترس نیست";
    if (ci.status === "queued") return "در صف";
    if (ci.status === "in_progress") return "در حال اجرا";
    if (ci.status !== "completed") return "وضعیت نامشخص";
    const labels = {
      success: "موفق",
      failure: "ناموفق",
      cancelled: "لغوشده",
      skipped: "اجرا نشده",
      timed_out: "پایان مهلت",
      action_required: "نیازمند اقدام",
      neutral: "خنثی",
      stale: "قدیمی",
    };
    return labels[ci.conclusion] || "تکمیل‌شده";
  }

  function statusClass(ci) {
    if (ci && ci.status === "completed" && ci.conclusion === "success" && ci.matches_latest_commit) {
      return "status status-active";
    }
    if (ci && (ci.status === "failure" || ci.conclusion === "failure" || ci.conclusion === "timed_out")) {
      return "status status-experimental";
    }
    return "status status-experimental";
  }

  function textElement(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value;
    return element;
  }

  function externalLink(url, label) {
    const link = document.createElement("a");
    link.className = "card-link";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    return link;
  }

  function renderProject(record) {
    const project = PROJECTS.find(item => item.id === record.id);
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.ecosystemProject = project.id;

    const ci = record.quality.latest_ci;
    card.append(
      textElement("span", statusClass(ci), ciLabel(ci)),
      textElement("h3", "", record.name),
    );

    const commit = record.repository.latest_commit;
    if (commit) {
      card.append(
        textElement("p", "", "آخرین commit شاخهٔ main: " + commit.short_sha),
        textElement("p", "card-meta", formatDate(commit.committed_at)),
        externalLink(commit.url, "مشاهده commit ↗"),
      );
    } else {
      card.append(textElement("p", "", "آخرین commit از GitHub دریافت نشد."));
    }

    if (ci) {
      const freshness = ci.matches_latest_commit ? "هم‌خوان با آخرین commit" : "مربوط به commit قبلی";
      card.append(
        textElement("p", "", "CI: " + ciLabel(ci) + " · " + freshness),
        textElement("p", "card-meta", formatDate(ci.updated_at)),
        externalLink(ci.url, "مشاهده اجرای CI ↗"),
      );
    } else {
      card.append(textElement("p", "", "اجرای CI قابل تأیید نیست."));
    }

    card.append(textElement("p", "card-meta", record.runtime.detail));
    return card;
  }

  function render(data) {
    const root = $("[data-ecosystem-status]");
    const grid = $("#ecosystemStatusGrid");
    const summary = $("#ecosystemStatusSummary");
    const source = $("#ecosystemStatusSource");
    const boundary = $("#ecosystemRuntimeBoundary");
    if (!root || !grid || !summary || !source || !boundary) return;

    const commitCount = data.projects.filter(item => item.repository.latest_commit).length;
    const ciCount = data.projects.filter(item => item.quality.latest_ci).length;
    const projectCount = new Intl.NumberFormat("fa-IR").format(PROJECTS.length);
    summary.textContent = "آخرین commit برای " + commitCount + " از " + projectCount +
      " مخزن و اجرای CI برای " + ciCount + " از " + projectCount + " مخزن دریافت شد.";
    source.textContent = (data.source === "github-public-api" ? "منبع: GitHub Public API" : "منبع: فایل جایگزین") +
      " · زمان تولید: " + formatDate(data.generated_at);
    boundary.textContent = "این پنل وضعیت اجرای زندهٔ وب‌سایت، Hub، ربات تلگرام، وب‌هوک یا پایگاه داده را بررسی نمی‌کند.";
    grid.replaceChildren(...data.projects.map(renderProject));
    root.dataset.state = commitCount || ciCount ? "available" : "unavailable";
    root.setAttribute("aria-busy", "false");
  }

  async function readBoundedJson(response) {
    const maxBytes = 16 * 1024;
    const reader = response.body && typeof response.body.getReader === "function"
      ? response.body.getReader()
      : null;
    if (!reader) {
      const body = await response.text();
      if (new TextEncoder().encode(body).byteLength > maxBytes) throw new Error("status_payload_too_large");
      return body;
    }

    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > maxBytes) {
          try {
            const cancellation = reader.cancel();
            if (cancellation && typeof cancellation.catch === "function") cancellation.catch(() => {});
          } catch { /* The stream may already be closed. */ }
          throw new Error("status_payload_too_large");
        }
        chunks.push(part.value);
      }
    } finally {
      if (typeof reader.releaseLock === "function") reader.releaseLock();
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    chunks.forEach(chunk => {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    });
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  async function load() {
    const root = $("[data-ecosystem-status]");
    const summary = $("#ecosystemStatusSummary");
    const source = $("#ecosystemStatusSource");
    const grid = $("#ecosystemStatusGrid");
    if (!root || !summary || !source || !grid) return;
    root.setAttribute("aria-busy", "true");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch("./ecosystem-status.json", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("status_unavailable");
      const contentType = response.headers.get("content-type") || "";
      if (!/^application\/json(?:\s*;|$)/i.test(contentType)) throw new Error("invalid_status_content_type");
      const data = JSON.parse(await readBoundedJson(response));
      if (!validStatus(data)) throw new Error("invalid_status_payload");
      render(data);
    } catch {
      root.dataset.state = "unavailable";
      root.setAttribute("aria-busy", "false");
      summary.textContent = "وضعیت عمومی مخزن‌ها فعلاً در دسترس نیست؛ برای بررسی مستقیم از پیوند هر مخزن استفاده کن.";
      source.textContent = "دادهٔ قابل تأیید دریافت نشد.";
      grid.replaceChildren(textElement("p", "empty-state", "نمای وضعیت در حال حاضر در دسترس نیست."));
    } finally {
      window.clearTimeout(timeout);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load, { once: true });
  } else {
    load();
  }
})();
