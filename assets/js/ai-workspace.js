(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const API = "https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/assistant/chat";
  const MAX_DOCUMENT_BYTES = 1024 * 1024;
  const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
  const planned = {
    generateText: ["تولید متن", "تولید متن عمومی با مدل زبانی هنوز به یک سرویس تولید متن متصل نیست. چت موجود فقط برای پاسخ به پرسش‌های مستند درباره خود سایت طراحی شده و جایگزین مدل عمومی نیست."],
    imageGenerate: ["تولید تصویر", "برای تولید تصویر باید یک ارائه‌دهنده مدل، محدودیت مصرف، مدیریت فایل خروجی و سیاست نگهداری داده مشخص و آزمایش شود."],
    videoGenerate: ["تولید ویدیو", "تولید ویدیو به سرویس سازگار، صف پردازش، پایش وضعیت و مدیریت فایل‌های حجیم نیاز دارد؛ در حال حاضر هیچ خروجی ویدیویی تولید نمی‌شود."],
    animateImage: ["متحرک‌سازی تصویر", "متحرک‌سازی تصویر هنوز به موتور ویدیویی یا سرویس تولید حرکت متصل نشده است."],
    musicGenerate: ["آهنگسازی موسیقی", "موتور تولید موسیقی و زیرساخت تحویل فایل صوتی هنوز متصل نیست."],
    lyrics: ["دستیار ترانه‌سرا", "تولید خلاقانه متن با مدل عمومی هنوز در این محصول فعال نشده است."],
    audioIdentify: ["تشخیص آهنگ از ویدیو", "برای تشخیص آهنگ از ویدیو به پردازش فایل صوتی/تصویری و سرویس تشخیص معتبر نیاز است."],
    musicSearch: ["جست‌وجو و پخش آهنگ", "فهرست آهنگ و سرویس پخش مجاز متصل نیست؛ این صفحه محتوای موسیقی را جست‌وجو یا پخش نمی‌کند."]
  };
  let imageBitmap = null;
  let imageRotation = 0;
  let lastWebsiteDocument = "";
  let searchIndexPromise = null;

  function setStatus(id, value) {
    const target = $("#" + id);
    if (target) target.textContent = value || "";
  }

  function go(view, item) {
    const plannedItem = planned[view];
    const actualView = plannedItem ? "planned" : view;
    $$(".view").forEach(panel => {
      const active = panel.dataset.panel === actualView;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
    $$(".nav-item").forEach(button => {
      const active = button.dataset.go === view;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const title = plannedItem ? plannedItem[0] : ({
      home: "خانه", chat: "چت هوشمند", voice: "چت صوتی", account: "مدیریت حساب کاربری",
      search: "جست‌وجوی هوشمند", documents: "دستیار اسناد", imageEditor: "ویرایشگر تصویر",
      tts: "تبدیل متن به گفتار", websiteBuilder: "سازنده وب‌سایت", developer: "ابزارهای توسعه"
    })[view] || "فضای کار";
    $("#activeTitle").textContent = title;
    if (plannedItem) {
      $("#plannedTitle").textContent = "این قابلیت هنوز متصل نیست.";
      $("#plannedName").textContent = plannedItem[0];
      $("#plannedDetails").textContent = plannedItem[1];
      $("#plannedDescription").textContent = "این گزینه در منو قرار دارد تا نقشه قابلیت‌های محصول روشن باشد؛ اما در نسخه فعلی خروجی ساختگی تولید نمی‌کند.";
    }
    closeSidebar();
    if (window.matchMedia("(max-width: 720px)").matches) $("#sidebarOpen").focus({ preventScroll: true });
    if (view === "search") $("#searchInput")?.focus({ preventScroll: true });
    if (view === "chat") $("#chatInput")?.focus({ preventScroll: true });
    if (item) item.blur();
  }

  function openSidebar() {
    $("#workspaceSidebar").removeAttribute("inert");
    $("#workspaceSidebar").classList.add("is-open");
    $("#sidebarScrim").hidden = false;
    requestAnimationFrame(() => $("#sidebarScrim").classList.add("is-visible"));
    $("#sidebarOpen").setAttribute("aria-expanded", "true");
  }
  function closeSidebar() {
    const sidebar = $("#workspaceSidebar");
    sidebar.classList.remove("is-open");
    if (window.matchMedia("(max-width: 720px)").matches) sidebar.setAttribute("inert", "");
    else sidebar.removeAttribute("inert");
    $("#sidebarScrim").classList.remove("is-visible");
    $("#sidebarScrim").hidden = true;
    $("#sidebarOpen").setAttribute("aria-expanded", "false");
  }

  function setupNavigation() {
    document.addEventListener("click", event => {
      const target = event.target.closest("[data-go]");
      if (target) go(target.dataset.go, target);
    });
    $("#sidebarOpen").addEventListener("click", openSidebar);
    $("#sidebarClose").addEventListener("click", closeSidebar);
    $("#sidebarScrim").addEventListener("click", closeSidebar);
    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) closeSidebar();
      else if (!$("#workspaceSidebar").classList.contains("is-open")) $("#workspaceSidebar").setAttribute("inert", "");
    });
    closeSidebar();
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeSidebar();
    });
  }

  function setupTheme() {
    const root = document.documentElement;
    let theme = "dark";
    try { theme = localStorage.getItem("mrsiavash-ai-workspace-theme") === "light" ? "light" : "dark"; } catch {}
    root.dataset.theme = theme;
    $("#themeToggle").addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      root.dataset.theme = theme;
      try { localStorage.setItem("mrsiavash-ai-workspace-theme", theme); } catch {}
      const meta = $('meta[name="theme-color"]');
      if (meta) meta.content = theme === "dark" ? "#111426" : "#f4f3f9";
    });
  }

  function addMessage(text, role, sources) {
    const row = document.createElement("div");
    row.className = role === "user" ? "user-message" : "assistant-message";
    if (role !== "user") {
      const avatar = document.createElement("span");
      avatar.className = "message-avatar";
      avatar.textContent = "AI";
      row.append(avatar);
    }
    const bubble = document.createElement("p");
    bubble.textContent = text;
    row.append(bubble);
    $("#chatMessages").append(row);
    if (Array.isArray(sources) && sources.length) {
      const links = document.createElement("div");
      links.className = "message-sources";
      for (const source of sources.slice(0, 3)) {
        try {
          const url = new URL(source.href, location.href);
          if (url.origin !== location.origin || !url.pathname.startsWith(location.pathname.replace(/[^/]*$/, ""))) continue;
          const link = document.createElement("a");
          link.href = url.href;
          link.textContent = String(source.title || "منبع مرتبط");
          links.append(link);
        } catch {}
      }
      if (links.childElementCount) $("#chatMessages").append(links);
    }
    $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  }

  function setupChat() {
    $("#chatForm").addEventListener("submit", async event => {
      event.preventDefault();
      const input = $("#chatInput");
      const message = input.value.trim();
      const submit = $('button[type="submit"]', event.currentTarget);
      if (!message || !$("#chatConsent").checked || submit.disabled) {
        setStatus("chatStatus", "برای ارسال پرسش، متن و تأیید حریم خصوصی لازم است.");
        return;
      }
      submit.disabled = true;
      setStatus("chatStatus", "در حال دریافت پاسخ مستند...");
      addMessage(message, "user");
      try {
        const response = await fetch(API, {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ message })
        });
        let data = {};
        try { data = await response.json(); } catch {}
        if (!response.ok) throw new Error(data.error?.message || "سرویس دستیار در دسترس نیست.");
        if (typeof data.answer !== "string" || !data.answer.trim()) throw new Error("پاسخ معتبری از سرویس دریافت نشد.");
        addMessage(data.answer, "assistant", data.sources);
        setStatus("chatStatus", "پاسخ دریافت شد. تاریخچه گفتگو در سرور ذخیره نمی‌شود.");
        input.value = "";
        $("#chatConsent").checked = false;
      } catch (error) {
        addMessage("در حال حاضر پاسخ دریافت نشد. " + (error instanceof Error ? error.message : "اتصال را بررسی کن."), "assistant");
        setStatus("chatStatus", "درخواست ناموفق بود؛ دوباره تلاش کن.");
      } finally {
        submit.disabled = false;
      }
    });
  }

  function normalize(value) {
    return String(value || "").normalize("NFKC").toLocaleLowerCase("fa")
      .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
      .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
      .replace(/\u200c/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  async function loadSearchIndex() {
    if (searchIndexPromise) return searchIndexPromise;
    searchIndexPromise = (async () => {
      const response = await fetch("./search-index.json", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("فهرست جست‌وجو در دسترس نیست.");
      const type = response.headers.get("content-type") || "";
      if (!/application\/json/i.test(type)) throw new Error("قالب فهرست جست‌وجو معتبر نیست.");
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > 160 * 1024) throw new Error("اندازه فهرست از حد مجاز بیشتر است.");
      const data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(buffer));
      if (data.schema !== "mr-siavash-ai-search-index" || data.version !== 1 || !Array.isArray(data.items) || data.items.length > 200) {
        throw new Error("ساختار فهرست جست‌وجو معتبر نیست.");
      }
      return data.items.filter(item => item && typeof item.title === "string" && typeof item.description === "string" && typeof item.href === "string");
    })();
    try { return await searchIndexPromise; }
    catch (error) { searchIndexPromise = null; throw error; }
  }

  function setupSearch() {
    $("#searchForm").addEventListener("submit", async event => {
      event.preventDefault();
      const query = normalize($("#searchInput").value).slice(0, 100);
      if (!query) return;
      const button = $('button[type="submit"]', event.currentTarget);
      button.disabled = true;
      setStatus("searchStatus", "در حال جست‌وجو در شاخص محلی...");
      $("#searchResults").replaceChildren();
      try {
        const items = await loadSearchIndex();
        const terms = [...new Set(query.split(/\s+/).filter(Boolean))];
        const ranked = items.map(item => {
          const title = normalize(item.title);
          const body = normalize([item.description, ...(Array.isArray(item.terms) ? item.terms : [])].join(" "));
          let score = title === query ? 100 : title.startsWith(query) ? 55 : title.includes(query) ? 30 : 0;
          for (const term of terms) {
            if (title.includes(term)) score += 12;
            if (body.includes(term)) score += 4;
          }
          return { item, score };
        }).filter(result => result.score > 0).sort((a, b) => b.score - a.score).slice(0, 12);
        if (!ranked.length) setStatus("نتیجه‌ای پیدا نشد. عبارت دیگری را امتحان کن.");
        else setStatus(ranked.length.toLocaleString("fa-IR") + " نتیجه از محتوای عمومی سایت");
        for (const result of ranked) {
          const url = new URL(result.item.href, location.href);
          const base = location.pathname.replace(/[^/]*$/, "");
          if (url.origin !== location.origin || !url.pathname.startsWith(base)) continue;
          const card = document.createElement("a");
          card.className = "search-result";
          card.href = url.href;
          const title = document.createElement("strong");
          title.textContent = result.item.title;
          const description = document.createElement("p");
          description.textContent = result.item.description;
          const kind = document.createElement("span");
          kind.textContent = result.item.type || "محتوا";
          card.append(title, description, kind);
          $("#searchResults").append(card);
        }
      } catch (error) {
        setStatus("جست‌وجو انجام نشد. " + (error instanceof Error ? error.message : ""));
      } finally {
        button.disabled = false;
      }
    });
  }

  function setupDocuments() {
    $("#documentFile").addEventListener("change", async event => {
      const file = event.target.files && event.target.files[0];
      $("#documentStats").hidden = true;
      $("#documentPreview").textContent = "";
      if (!file) return;
      const allowed = /\.(txt|md|csv|json)$/i.test(file.name);
      if (!allowed || file.size > MAX_DOCUMENT_BYTES) {
        setStatus("documentStatus", "فقط TXT، MD، CSV یا JSON تا سقف ۱ مگابایت پشتیبانی می‌شود.");
        event.target.value = "";
        return;
      }
      try {
        const text = await file.text();
        const words = text.trim() ? text.trim().split(/\s+/u).length : 0;
        const stats = $("#documentStats");
        stats.replaceChildren();
        for (const value of [
          file.name,
          (file.size / 1024).toFixed(1) + " KB",
          text.length.toLocaleString("fa-IR") + " نویسه",
          words.toLocaleString("fa-IR") + " واژه"
        ]) {
          const chip = document.createElement("span");
          chip.textContent = value;
          stats.append(chip);
        }
        stats.hidden = false;
        $("#documentPreview").textContent = text.slice(0, 20000) + (text.length > 20000 ? "\n\n… پیش‌نمایش برای کوتاه‌ماندن صفحه محدود شده است." : "");
        setStatus("documentStatus", "فایل فقط در حافظه مرورگر خوانده شد و به سرور ارسال نشد.");
      } catch {
        setStatus("documentStatus", "خواندن فایل ممکن نشد.");
      }
    });
  }

  function setupImageEditor() {
    const fileInput = $("#imageFile");
    const canvas = $("#imageCanvas");
    const context = canvas.getContext("2d");
    fileInput.addEventListener("change", async event => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > MAX_IMAGE_BYTES) {
        setStatus("imageStatus", "فقط PNG، JPG یا WebP تا سقف ۶ مگابایت پشتیبانی می‌شود.");
        fileInput.value = "";
        return;
      }
      try {
        const next = await createImageBitmap(file);
        if (next.width * next.height > 20000000) {
          next.close();
          throw new Error("ابعاد تصویر بیشتر از ۲۰ مگاپیکسل است.");
        }
        if (imageBitmap) imageBitmap.close();
        imageBitmap = next;
        imageRotation = 0;
        drawImage();
        $("#imagePlaceholder").hidden = true;
        canvas.hidden = false;
        $("#rotateImage").disabled = false;
        $("#downloadImage").disabled = false;
        setStatus("imageStatus", "تصویر در همین مرورگر بارگذاری شد؛ هیچ فایلی آپلود نشده است.");
      } catch (error) {
        setStatus("imageStatus", error instanceof Error ? error.message : "بازکردن تصویر ممکن نشد.");
      }
    });
    function drawImage() {
      if (!imageBitmap) return;
      const sideways = Math.abs(imageRotation % 180) === 90;
      canvas.width = sideways ? imageBitmap.height : imageBitmap.width;
      canvas.height = sideways ? imageBitmap.width : imageBitmap.height;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.save();
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(imageRotation * Math.PI / 180);
      context.drawImage(imageBitmap, -imageBitmap.width / 2, -imageBitmap.height / 2);
      context.restore();
    }
    $("#rotateImage").addEventListener("click", () => {
      if (!imageBitmap) return;
      imageRotation = (imageRotation + 90) % 360;
      drawImage();
    });
    $("#downloadImage").addEventListener("click", () => {
      if (!imageBitmap) return;
      canvas.toBlob(blob => {
        if (!blob) { setStatus("imageStatus", "ساخت فایل خروجی ممکن نشد."); return; }
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "mr-siavash-edited-image.png";
        link.click();
        URL.revokeObjectURL(url);
        setStatus("imageStatus", "خروجی PNG آماده شد.");
      }, "image/png");
    });
  }

  function speechSetup(textId, voiceId, rateId, speakId, stopId, statusId) {
    const text = $("#" + textId);
    const voiceSelect = $("#" + voiceId);
    const rate = rateId ? $("#" + rateId) : null;
    const speech = window.speechSynthesis;
    if (!speech || typeof window.SpeechSynthesisUtterance !== "function") {
      setStatus(statusId, "موتور گفتار این مرورگر در دسترس نیست.");
      $("#" + speakId).disabled = true;
      return;
    }
    const refresh = () => {
      const selected = voiceSelect.value;
      voiceSelect.replaceChildren();
      const base = document.createElement("option");
      base.value = "";
      base.textContent = "صدای پیش‌فرض دستگاه";
      voiceSelect.append(base);
      for (const [index, voice] of speech.getVoices().entries()) {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = voice.name + " (" + voice.lang + ")";
        voiceSelect.append(option);
      }
      if ([...voiceSelect.options].some(option => option.value === selected)) voiceSelect.value = selected;
    };
    refresh();
    speech.addEventListener("voiceschanged", refresh);
    $("#" + speakId).addEventListener("click", () => {
      const value = text.value.trim();
      if (!value) { setStatus(statusId, "ابتدا متن را وارد کن."); return; }
      speech.cancel();
      const utterance = new SpeechSynthesisUtterance(value);
      utterance.lang = "fa-IR";
      if (voiceSelect.value !== "") {
        const voice = speech.getVoices()[Number(voiceSelect.value)];
        if (voice) utterance.voice = voice;
      }
      if (rate) utterance.rate = Number(rate.value);
      utterance.onstart = () => setStatus(statusId, "در حال پخش با موتور صوتی دستگاه...");
      utterance.onend = () => setStatus(statusId, "پخش گفتار پایان یافت.");
      utterance.onerror = () => setStatus(statusId, "پخش گفتار در این مرورگر ناموفق بود.");
      speech.speak(utterance);
    });
    $("#" + stopId).addEventListener("click", () => {
      speech.cancel();
      setStatus(statusId, "پخش گفتار متوقف شد.");
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }
  function updateWebsite() {
    const title = escapeHtml($("#siteTitleInput").value.trim() || "وب‌سایت من");
    const description = escapeHtml($("#siteDescriptionInput").value.trim());
    const button = escapeHtml($("#siteButtonInput").value.trim() || "بیشتر بدانید");
    const color = /^#[0-9a-f]{6}$/i.test($("#siteColorInput").value) ? $("#siteColorInput").value : "#6d67e8";
    lastWebsiteDocument = '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      title + '</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f5fa;color:#24243a;font:16px/2 Tahoma,Arial,sans-serif}.card{width:min(680px,calc(100% - 32px));padding:42px;border-radius:24px;background:white;box-shadow:0 20px 70px #17204418}h1{font-size:clamp(30px,6vw,48px);line-height:1.4;margin:0 0 16px}p{color:#555a70}a{display:inline-block;margin-top:20px;padding:10px 22px;border-radius:10px;background:' +
      color + ';color:white;text-decoration:none}</style><main class="card"><h1>' + title + '</h1><p>' + description.replace(/\r?\n/g, "<br>") + '</p><a href="#more">' + button + '</a></main></html>';
    $("#websitePreview").srcdoc = lastWebsiteDocument;
    setStatus("builderStatus", "پیش‌نمایش به‌روزرسانی شد. کد سفارشی یا اسکریپت اجرا نمی‌شود.");
  }
  function setupWebsiteBuilder() {
    $("#builderForm").addEventListener("submit", event => {
      event.preventDefault();
      updateWebsite();
    });
    $("#downloadWebsite").addEventListener("click", () => {
      if (!lastWebsiteDocument) updateWebsite();
      const blob = new Blob([lastWebsiteDocument], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "my-website.html";
      link.click();
      URL.revokeObjectURL(url);
      setStatus("builderStatus", "فایل HTML دانلود شد.");
    });
    updateWebsite();
  }

  function init() {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    setupNavigation();
    setupTheme();
    setupChat();
    setupSearch();
    setupDocuments();
    setupImageEditor();
    speechSetup("voiceChatText", "voiceChatSelect", null, "voiceChatSpeak", "voiceChatStop", "voiceChatStatus");
    speechSetup("ttsText", "ttsVoice", "ttsRate", "ttsSpeak", "ttsStop", "ttsStatus");
    setupWebsiteBuilder();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();