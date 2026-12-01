import {
  BUILTIN_PROMPTS, PROMPT_STORAGE_KEY, SESSION_STORAGE_KEY,
  MAX_PROMPTS, MAX_SESSIONS, MAX_MESSAGES, MAX_PROMPT_BYTES,
  createPromptRecord, validatePrompts, validateSessions, parsePromptImport,
  mergePrompts, serializePromptExport, normalizeSearchTerm,
  formatPromptCategory, sessionToMarkdown
} from "./workspace-studio-core.mjs";

(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let customPrompts = [];
  let sessions = [];
  let editingPromptId = null;
  let activeSessionId = null;
  let commandItems = [];
  let commandIndex = 0;
  let skipSessionObserver = false;

  function setText(id, value) {
    const node = $("#" + id);
    if (node) node.textContent = value || "";
  }

  function readLocalList(key, validator, status) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return validator(parsed);
    } catch (error) {
      if (status) setText(status, error instanceof Error ? error.message : "خواندن اطلاعات محلی ممکن نشد.");
      return [];
    }
  }

  function writeLocalList(key, value, validator, status) {
    try {
      const clean = validator(value);
      localStorage.setItem(key, JSON.stringify(clean));
      return clean;
    } catch (error) {
      if (status) setText(status, error instanceof Error ? error.message : "ذخیره‌سازی محلی ممکن نشد.");
      return null;
    }
  }

  function newId(prefix) {
    if (crypto && typeof crypto.randomUUID === "function") return prefix + "-" + crypto.randomUUID();
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function promptCards() {
    return [...BUILTIN_PROMPTS, ...customPrompts];
  }

  function renderPrompts() {
    const grid = $("#promptGrid");
    if (!grid) return;
    const query = normalizeSearchTerm($("#promptSearch").value);
    const category = $("#promptCategory").value;
    const visible = promptCards().filter(prompt => {
      const text = normalizeSearchTerm([prompt.title, prompt.description, prompt.content, formatPromptCategory(prompt.category)].join(" "));
      return (category === "all" || prompt.category === category) && (!query || text.includes(query));
    });
    grid.replaceChildren();
    setText("promptCount", visible.length.toLocaleString("fa-IR") + " الگو · " + customPrompts.length.toLocaleString("fa-IR") + " شخصی");
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "prompt-empty";
      const title = document.createElement("strong");
      title.textContent = "چیزی پیدا نشد.";
      const body = document.createElement("p");
      body.textContent = "عبارت جست‌وجو یا دسته‌بندی را تغییر بده.";
      empty.append(title, body);
      grid.append(empty);
      return;
    }
    for (const prompt of visible) {
      const isBuiltIn = prompt.id.startsWith("builtin-");
      const card = document.createElement("article");
      card.className = "prompt-card" + (isBuiltIn ? " prompt-card-featured" : " prompt-card-personal");
      const cap = document.createElement("div");
      cap.className = "prompt-card-cap";
      const category = document.createElement("span");
      category.className = "prompt-category";
      category.textContent = formatPromptCategory(prompt.category);
      const kind = document.createElement("span");
      kind.className = "prompt-kind";
      kind.textContent = isBuiltIn ? "آماده استفاده" : "شخصی";
      cap.append(category, kind);
      const title = document.createElement("h3");
      title.textContent = prompt.title;
      const description = document.createElement("p");
      description.textContent = prompt.description || prompt.content.slice(0, 110);
      const preview = document.createElement("div");
      preview.className = "prompt-preview";
      preview.textContent = prompt.content.length > 180 ? prompt.content.slice(0, 180) + "…" : prompt.content;
      const actions = document.createElement("div");
      actions.className = "prompt-card-actions";
      const use = document.createElement("button");
      use.type = "button";
      use.className = "button button-primary";
      use.dataset.promptUse = prompt.id;
      use.textContent = "استفاده در چت";
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "button button-quiet";
      copy.dataset.promptCopy = prompt.id;
      copy.textContent = "کپی";
      actions.append(use, copy);
      if (!isBuiltIn) {
        const edit = document.createElement("button");
        edit.type = "button";
        edit.className = "icon-button-small";
        edit.dataset.promptEdit = prompt.id;
        edit.setAttribute("aria-label", "ویرایش " + prompt.title);
        edit.textContent = "✎";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-button-small is-danger";
        remove.dataset.promptDelete = prompt.id;
        remove.setAttribute("aria-label", "حذف " + prompt.title);
        remove.textContent = "×";
        actions.append(edit, remove);
      }
      card.append(cap, title, description, preview, actions);
      grid.append(card);
    }
  }

  function resetPromptForm() {
    editingPromptId = null;
    $("#promptCreateForm").reset();
    $("#savePromptButton").textContent = "ذخیره الگو";
    $("#cancelPromptEdit").hidden = true;
    setText("promptFormStatus", "");
  }

  function beginPromptEdit(prompt) {
    editingPromptId = prompt.id;
    $("#promptTitleInput").value = prompt.title;
    $("#promptCategoryInput").value = prompt.category;
    $("#promptDescriptionInput").value = prompt.description;
    $("#promptContentInput").value = prompt.content;
    $("#savePromptButton").textContent = "ذخیره تغییرات";
    $("#cancelPromptEdit").hidden = false;
    $("#promptTitleInput").focus();
    $("#promptCreateTitle").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function savePrompt(event) {
    event.preventDefault();
    const input = {
      title: $("#promptTitleInput").value,
      category: $("#promptCategoryInput").value,
      description: $("#promptDescriptionInput").value,
      content: $("#promptContentInput").value
    };
    try {
      if (editingPromptId) {
        const existing = customPrompts.find(prompt => prompt.id === editingPromptId);
        if (!existing) throw new Error("الگوی موردنظر دیگر وجود ندارد.");
        const updated = {
          ...existing,
          ...input,
          updatedAt: new Date().toISOString()
        };
        customPrompts = customPrompts.map(prompt => prompt.id === editingPromptId ? updated : prompt);
        customPrompts = validatePrompts(customPrompts);
      } else {
        if (customPrompts.length >= MAX_PROMPTS) throw new Error("ظرفیت کتابخانه پر شده است.");
        const record = createPromptRecord(input, () => newId("prompt"));
        customPrompts = validatePrompts([...customPrompts, record]);
      }
      const saved = writeLocalList(PROMPT_STORAGE_KEY, customPrompts, validatePrompts, "promptFormStatus");
      if (!saved) return;
      customPrompts = saved;
      resetPromptForm();
      renderPrompts();
      setText("promptFormStatus", "الگو فقط در همین مرورگر ذخیره شد.");
    } catch (error) {
      setText("promptFormStatus", error instanceof Error ? error.message : "ذخیره الگو ناموفق بود.");
    }
  }

  async function copyPrompt(prompt) {
    try {
      await navigator.clipboard.writeText(prompt.content);
      setText("promptFormStatus", "متن الگو کپی شد.");
    } catch {
      setText("promptFormStatus", "کپی خودکار در این مرورگر در دسترس نیست؛ از گزینه استفاده در چت کمک بگیر.");
    }
  }

  function usePrompt(prompt) {
    const chatInput = $("#chatInput");
    if (!chatInput) return;
    chatInput.value = prompt.content;
    chatInput.dispatchEvent(new Event("input", { bubbles: true }));
    const chatButton = $('[data-go="chat"]');
    if (chatButton) chatButton.click();
    window.setTimeout(() => {
      chatInput.focus();
      chatInput.setSelectionRange(chatInput.value.length, chatInput.value.length);
    }, 40);
    setText("chatSessionStatus", "الگوی «" + prompt.title + "» به کادر چت منتقل شد؛ پیش از ارسال آن را بازبینی کن.");
  }

  function setupPromptLibrary() {
    customPrompts = readLocalList(PROMPT_STORAGE_KEY, validatePrompts, "promptFormStatus");
    $("#promptSearch").addEventListener("input", renderPrompts);
    $("#promptCategory").addEventListener("change", renderPrompts);
    $("#promptCreateForm").addEventListener("submit", savePrompt);
    $("#cancelPromptEdit").addEventListener("click", resetPromptForm);
    $("#exportPrompts").addEventListener("click", () => {
      try {
        downloadFile("mr-siavash-ai-prompts.json", serializePromptExport(customPrompts), "application/json;charset=utf-8");
        setText("promptFormStatus", "خروجی JSON آماده شد.");
      } catch (error) {
        setText("promptFormStatus", error instanceof Error ? error.message : "خروجی‌گرفتن ناموفق بود.");
      }
    });
    $("#importPromptsFile").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      if (file.size > MAX_PROMPT_BYTES || !/\.json$/i.test(file.name)) {
        setText("promptFormStatus", "فقط فایل JSON تا سقف ۱۰۰ کیلوبایت پذیرفته می‌شود.");
        event.target.value = "";
        return;
      }
      try {
        const incoming = parsePromptImport(await file.text());
        customPrompts = mergePrompts(customPrompts, incoming);
        const saved = writeLocalList(PROMPT_STORAGE_KEY, customPrompts, validatePrompts, "promptFormStatus");
        if (!saved) return;
        customPrompts = saved;
        renderPrompts();
        setText("promptFormStatus", incoming.length.toLocaleString("fa-IR") + " الگو وارد شد.");
      } catch (error) {
        setText("promptFormStatus", error instanceof Error ? error.message : "واردکردن الگو ناموفق بود.");
      } finally {
        event.target.value = "";
      }
    });
    $("#promptGrid").addEventListener("click", async event => {
      const target = event.target.closest("button");
      if (!target) return;
      const id = target.dataset.promptUse || target.dataset.promptCopy || target.dataset.promptEdit || target.dataset.promptDelete;
      if (!id) return;
      const prompt = promptCards().find(item => item.id === id);
      if (!prompt) return;
      if (target.dataset.promptUse) usePrompt(prompt);
      if (target.dataset.promptCopy) await copyPrompt(prompt);
      if (target.dataset.promptEdit) beginPromptEdit(prompt);
      if (target.dataset.promptDelete && window.confirm("الگوی «" + prompt.title + "» حذف شود؟")) {
        customPrompts = customPrompts.filter(item => item.id !== id);
        const saved = writeLocalList(PROMPT_STORAGE_KEY, customPrompts, validatePrompts, "promptFormStatus");
        if (saved) {
          customPrompts = saved;
          renderPrompts();
          if (editingPromptId === id) resetPromptForm();
          setText("promptFormStatus", "الگو حذف شد.");
        }
      }
    });
    renderPrompts();
  }

  function collectChatMessages() {
    const messages = $$("#chatMessages .user-message, #chatMessages .assistant-message")
      .map(row => {
        const bubble = $("p", row);
        const content = bubble?.textContent?.trim() || "";
        const role = row.classList.contains("user-message") ? "user" : "assistant";
        return content ? { role, content } : null;
      }).filter(Boolean);
    return messages;
  }

  function currentSessionRecord() {
    const messages = collectChatMessages();
    if (!messages.some(message => message.role === "user")) {
      throw new Error("هنوز پیامی برای ذخیره‌کردن وجود ندارد.");
    }
    if (messages.length > MAX_MESSAGES) {
      throw new Error("این جلسه بیش از " + MAX_MESSAGES + " پیام دارد؛ فعلاً پیام‌های اضافی را در یک فایل Markdown خروجی بگیر.");
    }
    const now = new Date().toISOString();
    const firstUser = messages.find(message => message.role === "user");
    const title = firstUser.content.replace(/\s+/g, " ").slice(0, 76) || "گفت‌وگوی بدون عنوان";
    const existing = sessions.find(session => session.id === activeSessionId);
    return {
      id: existing?.id || newId("session"),
      title,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      messages
    };
  }

  function saveCurrentSession() {
    try {
      const record = currentSessionRecord();
      const next = [record, ...sessions.filter(session => session.id !== record.id)];
      if (next.length > MAX_SESSIONS) {
        setText("chatSessionStatus", "ظرفیت " + MAX_SESSIONS + " جلسه پر شده است؛ از صفحه جلسه‌ها یک مورد قدیمی را حذف کن.");
        return;
      }
      const saved = writeLocalList(SESSION_STORAGE_KEY, next, validateSessions, "chatSessionStatus");
      if (!saved) return;
      sessions = saved;
      activeSessionId = record.id;
      renderSessions();
      setText("chatSessionStatus", "جلسه «" + record.title + "» روی همین دستگاه ذخیره شد.");
    } catch (error) {
      setText("chatSessionStatus", error instanceof Error ? error.message : "ذخیره جلسه ناموفق بود.");
    }
  }

  function exportSession(session) {
    try {
      const markdown = sessionToMarkdown(session);
      downloadFile("mr-siavash-session-" + session.id.slice(-8) + ".md", markdown, "text/markdown;charset=utf-8");
      setText("chatSessionStatus", "فایل Markdown آماده شد.");
    } catch (error) {
      setText("chatSessionStatus", error instanceof Error ? error.message : "خروجی جلسه ناموفق بود.");
    }
  }

  function renderChatMessages(messages) {
    const container = $("#chatMessages");
    container.replaceChildren();
    for (const message of messages) {
      const row = document.createElement("div");
      row.className = message.role === "user" ? "user-message" : "assistant-message";
      if (message.role === "assistant") {
        const avatar = document.createElement("span");
        avatar.className = "message-avatar";
        avatar.textContent = "AI";
        row.append(avatar);
      }
      const bubble = document.createElement("p");
      bubble.textContent = message.content;
      row.append(bubble);
      container.append(row);
    }
    container.scrollTop = container.scrollHeight;
  }

  function restoreSession(session) {
    const hasConversation = collectChatMessages().some(message => message.role === "user");
    if (hasConversation && !window.confirm("گفت‌وگوی جاری جایگزین جلسه انتخاب‌شده شود؟ ابتدا گفت‌وگوی جاری را ذخیره کن تا از دست نرود.")) return;
    skipSessionObserver = true;
    renderChatMessages(session.messages);
    activeSessionId = session.id;
    goToView("chat");
    setText("chatSessionStatus", "جلسه «" + session.title + "» از حافظه محلی بارگذاری شد.");
    window.setTimeout(() => { skipSessionObserver = false; }, 0);
  }

  function downloadSessionFromCard(session) {
    try {
      downloadFile("mr-siavash-session-" + session.id.slice(-8) + ".md", sessionToMarkdown(session), "text/markdown;charset=utf-8");
    } catch (error) {
      setText("sessionCount", error instanceof Error ? error.message : "ساخت خروجی ناموفق بود.");
    }
  }

  function renderSessions() {
    const grid = $("#sessionList");
    if (!grid) return;
    grid.replaceChildren();
    setText("sessionCount", sessions.length
      ? sessions.length.toLocaleString("fa-IR") + " جلسه ذخیره‌شده روی این دستگاه"
      : "هنوز جلسه‌ای ذخیره نشده است.");
    setText("sessionNavCount", sessions.length.toLocaleString("fa-IR"));
    if (!sessions.length) {
      const empty = document.createElement("div");
      empty.className = "session-empty";
      const symbol = document.createElement("span");
      symbol.textContent = "▤";
      const title = document.createElement("strong");
      title.textContent = "اینجا هنوز خلوت است.";
      const body = document.createElement("p");
      body.textContent = "یک گفت‌وگو را از صفحه چت ذخیره کن تا اینجا در دسترس باشد.";
      const action = document.createElement("button");
      action.type = "button";
      action.className = "button button-primary";
      action.dataset.go = "chat";
      action.textContent = "رفتن به چت";
      empty.append(symbol, title, body, action);
      grid.append(empty);
      return;
    }
    for (const session of sessions) {
      const card = document.createElement("article");
      card.className = "session-card" + (session.id === activeSessionId ? " is-active" : "");
      const top = document.createElement("div");
      top.className = "session-card-top";
      const badge = document.createElement("span");
      badge.className = "session-card-badge";
      badge.textContent = session.id === activeSessionId ? "جلسه فعال" : "ذخیره محلی";
      const time = document.createElement("time");
      time.dateTime = session.updatedAt;
      time.textContent = new Date(session.updatedAt).toLocaleDateString("fa-IR", { year:"numeric", month:"short", day:"numeric" });
      top.append(badge, time);
      const title = document.createElement("h3");
      title.textContent = session.title;
      const preview = document.createElement("p");
      const firstAssistant = session.messages.find(message => message.role === "assistant" && message.content);
      preview.textContent = firstAssistant?.content.slice(0, 150) || session.messages[0]?.content.slice(0, 150) || "";
      const meta = document.createElement("small");
      meta.textContent = session.messages.length.toLocaleString("fa-IR") + " پیام";
      const actions = document.createElement("div");
      actions.className = "session-card-actions";
      const load = document.createElement("button");
      load.type = "button";
      load.className = "button button-primary";
      load.dataset.sessionLoad = session.id;
      load.textContent = "بازکردن";
      const exportButton = document.createElement("button");
      exportButton.type = "button";
      exportButton.className = "button button-quiet";
      exportButton.dataset.sessionExport = session.id;
      exportButton.textContent = "خروجی";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-button-small is-danger";
      remove.dataset.sessionDelete = session.id;
      remove.setAttribute("aria-label", "حذف جلسه " + session.title);
      remove.textContent = "×";
      actions.append(load, exportButton, remove);
      card.append(top, title, preview, meta, actions);
      grid.append(card);
    }
  }

  function goToView(name) {
    const target = $('[data-go="' + name + '"]');
    if (target) target.click();
  }

  function newChat() {
    const hasMessages = collectChatMessages().some(message => message.role === "user");
    if (hasMessages && !window.confirm("گفت‌وگوی فعلی پاک شود؟ اگر لازم است ابتدا آن را ذخیره کن.")) return;
    activeSessionId = null;
    renderChatMessages([{ role:"assistant", content:"گفت‌وگوی تازه آماده است. سؤال یا موضوعت را بنویس." }]);
    $("#chatInput").value = "";
    $("#chatConsent").checked = false;
    setText("chatSessionStatus", "گفت‌وگوی تازه آماده شد؛ چیزی به حافظه ابری ارسال نشده است.");
    goToView("chat");
  }

  function setupSessions() {
    sessions = readLocalList(SESSION_STORAGE_KEY, validateSessions, "sessionCount");
    $("#saveChatSession").addEventListener("click", saveCurrentSession);
    $("#exportChatSession").addEventListener("click", () => {
      try {
        const record = currentSessionRecord();
        exportSession(record);
      } catch (error) {
        setText("chatSessionStatus", error instanceof Error ? error.message : "خروجی جلسه ناموفق بود.");
      }
    });
    $("#newChatSession").addEventListener("click", newChat);
    $("#clearAllSessions").addEventListener("click", () => {
      if (!sessions.length || !window.confirm("تمام جلسه‌های ذخیره‌شده از همین مرورگر حذف شوند؟ این کار قابل بازگشت نیست.")) return;
      sessions = [];
      const saved = writeLocalList(SESSION_STORAGE_KEY, sessions, validateSessions, "sessionCount");
      if (!saved) return;
      sessions = saved;
      activeSessionId = null;
      renderSessions();
    });
    $("#sessionList").addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      const id = button.dataset.sessionLoad || button.dataset.sessionExport || button.dataset.sessionDelete;
      if (!id) return;
      const session = sessions.find(item => item.id === id);
      if (!session) return;
      if (button.dataset.sessionLoad) restoreSession(session);
      if (button.dataset.sessionExport) downloadSessionFromCard(session);
      if (button.dataset.sessionDelete && window.confirm("جلسه «" + session.title + "» حذف شود؟")) {
        sessions = sessions.filter(item => item.id !== id);
        const saved = writeLocalList(SESSION_STORAGE_KEY, sessions, validateSessions, "sessionCount");
        if (!saved) return;
        sessions = saved;
        if (activeSessionId === id) activeSessionId = null;
        renderSessions();
      }
    });
    renderSessions();
    const chat = $("#chatMessages");
    if (chat && "MutationObserver" in window) {
      const observer = new MutationObserver(() => {
        if (skipSessionObserver) return;
        if (activeSessionId) setText("chatSessionStatus", "تغییرات جدید ذخیره نشده‌اند؛ برای به‌روزرسانی جلسه، «ذخیره جلسه» را بزن.");
      });
      observer.observe(chat, { childList:true, subtree:true, characterData:true });
    }
  }

  function buildCommands() {
    return [
      { label:"خانه", hint:"رفتن به داشبورد", group:"ناوبری", action:() => goToView("home") },
      { label:"چت هوشمند", hint:"شروع یا ادامه گفت‌وگو", group:"ناوبری", action:() => goToView("chat") },
      { label:"کتابخانه پرامپت", hint:"الگوهای آماده و شخصی", group:"ناوبری", action:() => goToView("prompts") },
      { label:"جلسه‌های من", hint:"بازیابی یا خروجی گفت‌وگو", group:"ناوبری", action:() => goToView("sessions") },
      { label:"اتصال APIها", hint:"مدیریت مدل‌های شخصی", group:"ناوبری", action:() => goToView("providers") },
      { label:"جست‌وجوی هوشمند", hint:"جست‌وجو در محتوای سایت", group:"ناوبری", action:() => goToView("search") },
      { label:"دستیار اسناد", hint:"خواندن فایل در مرورگر", group:"ابزارها", action:() => goToView("documents") },
      { label:"ویرایشگر تصویر", hint:"ویرایش محلی تصویر", group:"ابزارها", action:() => goToView("imageEditor") },
      { label:"سازنده وب‌سایت", hint:"ساخت پیش‌نمایش HTML", group:"ابزارها", action:() => goToView("websiteBuilder") },
      { label:"ذخیره جلسه جاری", hint:"ذخیره در همین دستگاه", group:"اقدام سریع", action:saveCurrentSession },
      { label:"گفت‌وگوی تازه", hint:"شروع یک جلسه جدید", group:"اقدام سریع", action:newChat },
      { label:"تغییر پوسته", hint:"روشن / تیره", group:"اقدام سریع", action:() => $("#themeToggle").click() }
    ];
  }

  function renderCommands(query = "") {
    const results = $("#commandResults");
    if (!results) return;
    const normalized = normalizeSearchTerm(query);
    const matches = commandItems.filter(item => !normalized || normalizeSearchTerm(item.label + " " + item.hint + " " + item.group).includes(normalized));
    results.replaceChildren();
    commandIndex = Math.max(0, Math.min(commandIndex, matches.length - 1));
    matches.forEach((item, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "command-result" + (index === commandIndex ? " is-selected" : "");
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", index === commandIndex ? "true" : "false");
      const icon = document.createElement("span");
      icon.className = "command-result-icon";
      icon.textContent = item.group === "اقدام سریع" ? "↗" : item.group === "ابزارها" ? "⌘" : "◈";
      const copy = document.createElement("span");
      copy.className = "command-result-copy";
      const label = document.createElement("strong");
      label.textContent = item.label;
      const hint = document.createElement("small");
      hint.textContent = item.hint;
      copy.append(label, hint);
      const group = document.createElement("small");
      group.className = "command-result-group";
      group.textContent = item.group;
      button.append(icon, copy, group);
      button.addEventListener("click", () => executeCommand(item));
      results.append(button);
    });
    setText("commandResultCount", matches.length.toLocaleString("fa-IR") + " فرمان");
    if (!matches.length) {
      const empty = document.createElement("p");
      empty.className = "command-empty";
      empty.textContent = "فرمانی با این عبارت پیدا نشد.";
      results.append(empty);
    }
  }

  function executeCommand(item) {
    $("#commandDialog").close();
    item.action();
  }

  function openCommandPalette() {
    const dialog = $("#commandDialog");
    if (!dialog.open) dialog.showModal();
    $("#commandSearch").value = "";
    commandIndex = 0;
    renderCommands("");
    window.setTimeout(() => $("#commandSearch").focus(), 0);
  }

  function setupCommandPalette() {
    commandItems = buildCommands();
    $("#commandOpen").addEventListener("click", openCommandPalette);
    $("#commandClose").addEventListener("click", () => $("#commandDialog").close());
    $("#commandSearch").addEventListener("input", () => {
      commandIndex = 0;
      renderCommands($("#commandSearch").value);
    });
    $("#commandSearch").addEventListener("keydown", event => {
      const count = $$(".command-result", $("#commandResults")).length;
      if (event.key === "ArrowDown" && count) {
        event.preventDefault();
        commandIndex = (commandIndex + 1) % count;
        renderCommands($("#commandSearch").value);
      } else if (event.key === "ArrowUp" && count) {
        event.preventDefault();
        commandIndex = (commandIndex - 1 + count) % count;
        renderCommands($("#commandSearch").value);
      } else if (event.key === "Enter" && count) {
        event.preventDefault();
        const match = commandItems.filter(item => normalizeSearchTerm(item.label + " " + item.hint + " " + item.group).includes(normalizeSearchTerm($("#commandSearch").value)))[commandIndex];
        if (match) executeCommand(match);
      }
    });
    $("#commandDialog").addEventListener("cancel", () => {
      $("#commandSearch").value = "";
    });
    $("#commandDialog").addEventListener("click", event => {
      if (event.target === $("#commandDialog")) $("#commandDialog").close();
    });
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openCommandPalette();
      }
    });
  }

  function init() {
    if (!$("#promptGrid") || !$("#commandDialog")) return;
    setupPromptLibrary();
    setupSessions();
    setupCommandPalette();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();