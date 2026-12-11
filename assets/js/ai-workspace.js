import { PROVIDERS, MAX_PROFILES, createVault, unlockVault, updateVault, callProvider } from "./provider-vault-core.mjs";
(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const API = "https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/assistant/chat";
  const RELAY_API = "https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/assistant/relay";
  const RELAY_POLL_INTERVAL_MS = 2000;
  const RELAY_MAX_WAIT_MS = 85000;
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

  const VAULT_DB_NAME = "mr-siavash-ai-private-provider-vault";
  const VAULT_DB_VERSION = 1;
  const VAULT_IDLE_MS = 10 * 60 * 1000;
  let vaultDatabasePromise = null;
  let vaultEncryptedRecord = null;
  let vaultCryptoKey = null;
  let vaultProfiles = [];
  let vaultUnlocked = false;
  let vaultIdleTimer = null;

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
      search: "جست‌وجوی هوشمند", providers: "اتصال APIها", prompts: "کتابخانه پرامپت", sessions: "جلسه‌های من", documents: "دستیار اسناد", imageEditor: "ویرایشگر تصویر",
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

  function openVaultDatabase() {
    if (!("indexedDB" in window)) return Promise.reject(new Error("مرورگر از IndexedDB پشتیبانی نمی‌کند."));
    if (vaultDatabasePromise) return vaultDatabasePromise;
    vaultDatabasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("vaults")) db.createObjectStore("vaults", { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error("بازکردن مخزن محلی ناموفق بود."));
      request.onblocked = () => reject(new Error("مخزن محلی توسط زبانه دیگری در حال استفاده است."));
    });
    return vaultDatabasePromise;
  }

  async function readEncryptedVault() {
    const db = await openVaultDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("vaults", "readonly");
      const request = tx.objectStore("vaults").get("main");
      request.onsuccess = () => resolve(request.result?.record || null);
      request.onerror = () => reject(new Error("خواندن وضعیت خزانه ناموفق بود."));
    });
  }

  async function writeEncryptedVault(record) {
    const db = await openVaultDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("vaults", "readwrite");
      tx.objectStore("vaults").put({ id: "main", record });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("ذخیره خزانه رمزنگاری‌شده ناموفق بود."));
      tx.onabort = () => reject(new Error("ذخیره خزانه لغو شد."));
    });
  }

  async function deleteEncryptedVault() {
    const db = await openVaultDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("vaults", "readwrite");
      tx.objectStore("vaults").delete("main");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("حذف خزانه محلی ناموفق بود."));
      tx.onabort = () => reject(new Error("حذف خزانه لغو شد."));
    });
  }

  function showVaultPanels() {
    $("#providerVaultCreate").hidden = Boolean(vaultEncryptedRecord);
    $("#providerVaultUnlock").hidden = !vaultEncryptedRecord || vaultUnlocked;
    $("#providerVaultActive").hidden = !vaultUnlocked;
    $("#providerVaultStatus").textContent = vaultUnlocked
      ? "خزانه باز است. پس از ۱۰ دقیقه بی‌کاری یا خروج از صفحه، به‌طور خودکار قفل می‌شود."
      : vaultEncryptedRecord ? "خزانه محلی موجود است و برای دسترسی باید باز شود." : "هنوز خزانه‌ای در این مرورگر ساخته نشده است.";
  }

  function refreshVaultTimer() {
    if (vaultIdleTimer) window.clearTimeout(vaultIdleTimer);
    if (!vaultUnlocked) return;
    vaultIdleTimer = window.setTimeout(() => lockProviderVault("به دلیل ۱۰ دقیقه بی‌کاری، خزانه به‌طور خودکار قفل شد."), VAULT_IDLE_MS);
  }

  function lockProviderVault(message = "خزانه قفل شد.") {
    if (vaultIdleTimer) window.clearTimeout(vaultIdleTimer);
    vaultIdleTimer = null;
    vaultCryptoKey = null;
    vaultProfiles = [];
    vaultUnlocked = false;
    $("#providerApiKey").value = "";
    $("#vaultCreatePass").value = "";
    $("#vaultCreateConfirm").value = "";
    $("#vaultUnlockPass").value = "";
    $("#providerRiskConsent").checked = false;
    refreshProviderLists();
    showVaultPanels();
    setStatus("providerVaultStatus", message);
    updateChatModeUI();
  }

  function profileById(id) {
    return vaultProfiles.find(profile => profile.id === id) || null;
  }

  function makeOption(value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  }

  function fillProviderSelect(select, placeholder, keepValue) {
    if (!select) return;
    const previous = keepValue || select.value;
    select.replaceChildren(makeOption("", placeholder));
    for (const profile of vaultProfiles) {
      select.append(makeOption(profile.id, profile.label + " · " + profile.model));
    }
    if (vaultProfiles.some(profile => profile.id === previous)) select.value = previous;
    else if (vaultProfiles.length) select.value = vaultProfiles[0].id;
  }

  function refreshProviderLists() {
    const list = $("#providerList");
    if (list) {
      list.replaceChildren();
      if (!vaultUnlocked || !vaultProfiles.length) {
        const empty = document.createElement("p");
        empty.className = "fine-print";
        empty.textContent = vaultUnlocked ? "هنوز اتصالی اضافه نشده است." : "برای دیدن اتصال‌ها ابتدا خزانه را باز کن.";
        list.append(empty);
      } else {
        for (const profile of vaultProfiles) {
          const provider = PROVIDERS[profile.provider];
          const card = document.createElement("article");
          card.className = "provider-connection-card";
          const details = document.createElement("div");
          const name = document.createElement("strong");
          name.textContent = profile.label;
          const meta = document.createElement("small");
          meta.textContent = provider.label + " · " + profile.model;
          const secret = document.createElement("small");
          secret.className = "provider-key-state";
          secret.textContent = "کلید رمز‌شده · فقط هنگام درخواست باز می‌شود";
          details.append(name, meta, secret);
          const actions = document.createElement("div");
          actions.className = "provider-actions";
          const test = document.createElement("button");
          test.type = "button";
          test.className = "button button-quiet";
          test.dataset.providerTest = profile.id;
          test.textContent = "آزمون اتصال";
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "button button-danger";
          remove.dataset.providerRemove = profile.id;
          remove.textContent = "حذف";
          actions.append(test, remove);
          card.append(details, actions);
          list.append(card);
        }
      }
    }

    const currentChat = $("#chatProviderSelect")?.value;
    fillProviderSelect($("#chatProviderSelect"), "انتخاب اتصال", currentChat);
    fillProviderSelect($("#compareProviderA"), "انتخاب مدل اول");
    fillProviderSelect($("#compareProviderB"), "انتخاب مدل دوم", vaultProfiles[1]?.id || "");
    $("#vaultProfileCount").textContent = vaultProfiles.length.toLocaleString("fa-IR") + " اتصال از حداکثر " + MAX_PROFILES.toLocaleString("fa-IR");
    $("#compareProviders").disabled = !vaultUnlocked || vaultProfiles.length < 2;
  }

  function updateChatModeUI() {
    const mode = $("#chatMode")?.value || "site";
    const personal = mode === "personal";
    const hub = mode === "hub";
    $("#chatProviderRow").hidden = !personal;
    $("#chatConsentText").textContent = personal
      ? "می‌پذیرم متن این پیام مستقیماً به ارائه‌دهنده مدل انتخابی فرستاده شود و ممکن است از سهمیه یا اعتبار حسابم مصرف کند."
      : hub
        ? "می‌پذیرم فقط همین پرسش عمومی برای پردازش محلی به HUB جفت‌شده ارسال شود؛ بدون حافظه خصوصی، فایل‌ها، وظایف یا ابزارها."
        : "می‌پذیرم فقط همین پرسش برای پاسخ‌گویی به سرویس دانش سایت ارسال شود.";
    const noticeTitle = $(".chat-notice b");
    const noticeText = $(".chat-notice span");
    if (noticeTitle && noticeText) {
      noticeTitle.textContent = personal ? "اتصال شخصی" : hub ? "HUB محلی" : "دستیار دانش سایت";
      noticeText.textContent = personal
        ? "متن پیام مستقیماً و بدون عبور از Gateway پروژه به ارائه‌دهنده انتخابی ارسال می‌شود. کلید فقط از خزانه محلی باز می‌شود."
        : hub
          ? "فقط پیام فعلی و رضایت صریح تو به Gateway می‌رود و از صف محدود به HUB محلیِ جفت‌شده تحویل می‌شود. HUB فقط همین Scope عمومی را دارد و به حافظه خصوصی، فایل‌ها، وظایف، ابزارها یا دستگاه‌ها دسترسی نمی‌گیرد. اگر HUB آفلاین یا غیرفعال باشد، پیام خودکار به سرویس دیگری فرستاده نمی‌شود."
          : "فقط پرسش جاری، پس از تأیید جداگانه، به Gateway ارسال می‌شود. از ارسال اطلاعات خصوصی خودداری کن.";
    }
  }

  async function persistProviderProfiles(nextProfiles) {
    if (!vaultUnlocked || !vaultEncryptedRecord || !vaultCryptoKey) throw new Error("خزانه قفل است.");
    const nextRecord = await updateVault(vaultEncryptedRecord, vaultCryptoKey, nextProfiles);
    await writeEncryptedVault(nextRecord);
    vaultEncryptedRecord = nextRecord;
    vaultProfiles = nextProfiles;
    refreshVaultTimer();
    refreshProviderLists();
  }

  async function initializeProviderVault() {
    try {
      vaultEncryptedRecord = await readEncryptedVault();
      showVaultPanels();
      refreshProviderLists();
      updateChatModeUI();
    } catch (error) {
      setStatus("providerVaultStatus", error instanceof Error ? error.message : "خزانه در دسترس نیست.");
      $("#providerVaultCreate").hidden = true;
      $("#providerVaultUnlock").hidden = true;
      $("#providerVaultActive").hidden = true;
    }
  }

  function setupProviderFormDefaults() {
    $("#providerType").addEventListener("change", () => {
      const provider = PROVIDERS[$("#providerType").value];
      if (!provider) return;
      $("#providerModel").value = provider.defaultModel;
      $("#providerModel").placeholder = provider.defaultModel || "شناسه مدل را از مستندات ارائه‌دهنده وارد کن.";
      $("#providerLabel").placeholder = provider.label + " شخصی";
    });
  }

  function setupProviderVault() {
    setupProviderFormDefaults();

    $("#vaultCreateForm").addEventListener("submit", async event => {
      event.preventDefault();
      const passphrase = $("#vaultCreatePass").value;
      if (passphrase !== $("#vaultCreateConfirm").value) {
        setStatus("vaultCreateStatus", "دو گذرواژه یکسان نیستند.");
        return;
      }
      const button = $('button[type="submit"]', event.currentTarget);
      button.disabled = true;
      setStatus("vaultCreateStatus", "در حال ساخت کلید رمزنگاری...");
      try {
        const created = await createVault(passphrase);
        await writeEncryptedVault(created.record);
        vaultEncryptedRecord = created.record;
        vaultCryptoKey = created.cryptoKey;
        vaultProfiles = [];
        vaultUnlocked = true;
        $("#vaultCreatePass").value = "";
        $("#vaultCreateConfirm").value = "";
        showVaultPanels();
        refreshProviderLists();
        refreshVaultTimer();
        setStatus("providerVaultStatus", "خزانه رمزنگاری‌شده روی همین مرورگر ساخته شد.");
      } catch (error) {
        setStatus("vaultCreateStatus", error instanceof Error ? error.message : "ساخت خزانه ناموفق بود.");
      } finally {
        button.disabled = false;
      }
    });

    $("#vaultUnlockForm").addEventListener("submit", async event => {
      event.preventDefault();
      if (!vaultEncryptedRecord) return;
      const button = $('button[type="submit"]', event.currentTarget);
      button.disabled = true;
      setStatus("vaultUnlockStatus", "در حال بازکردن خزانه...");
      try {
        const opened = await unlockVault($("#vaultUnlockPass").value, vaultEncryptedRecord);
        vaultCryptoKey = opened.cryptoKey;
        vaultProfiles = opened.profiles;
        vaultUnlocked = true;
        $("#vaultUnlockPass").value = "";
        showVaultPanels();
        refreshProviderLists();
        refreshVaultTimer();
        setStatus("providerVaultStatus", "خزانه با موفقیت باز شد.");
      } catch (error) {
        setStatus("vaultUnlockStatus", error instanceof Error ? error.message : "بازکردن خزانه ناموفق بود.");
      } finally {
        button.disabled = false;
      }
    });

    $("#providerConnectionForm").addEventListener("submit", async event => {
      event.preventDefault();
      if (!vaultUnlocked) {
        setStatus("providerFormStatus", "ابتدا خزانه را باز کن.");
        return;
      }
      if (!$("#providerRiskConsent").checked) {
        setStatus("providerFormStatus", "تأیید آگاهانه ریسک این حالت لازم است.");
        return;
      }
      if (vaultProfiles.length >= MAX_PROFILES) {
        setStatus("providerFormStatus", "حداکثر " + MAX_PROFILES + " اتصال قابل ذخیره است.");
        return;
      }
      const button = $('button[type="submit"]', event.currentTarget);
      button.disabled = true;
      try {
        const providerId = $("#providerType").value;
        const provider = PROVIDERS[providerId];
        const apiKey = $("#providerApiKey").value;
        const model = $("#providerModel").value.trim();
        const label = $("#providerLabel").value.trim() || provider.label + " " + (vaultProfiles.length + 1);
        const profile = {
          id: crypto.randomUUID(),
          provider: providerId,
          label,
          model,
          apiKey,
          addedAt: new Date().toISOString()
        };
        await persistProviderProfiles([...vaultProfiles, profile]);
        $("#providerApiKey").value = "";
        $("#providerLabel").value = "";
        $("#providerRiskConsent").checked = false;
        setStatus("providerFormStatus", "اتصال رمزگذاری و ذخیره شد. حالا می‌توانی آن را آزمایش کنی.");
      } catch (error) {
        setStatus("providerFormStatus", error instanceof Error ? error.message : "ذخیره اتصال ناموفق بود.");
      } finally {
        button.disabled = false;
      }
    });

    $("#providerType").dispatchEvent(new Event("change"));

    for (const eventName of ["pointerdown", "keydown", "input"]) {
      document.addEventListener(eventName, () => {
        if (vaultUnlocked) refreshVaultTimer();
      }, { passive: true });
    }
    window.addEventListener("pageshow", () => {
      if (!vaultUnlocked) initializeProviderVault();
    });
    $("#providerList").addEventListener("click", async event => {
      const testButton = event.target.closest("[data-provider-test]");
      const removeButton = event.target.closest("[data-provider-remove]");
      if (testButton) {
        const profile = profileById(testButton.dataset.providerTest);
        if (!profile || !vaultUnlocked) return;
        testButton.disabled = true;
        testButton.textContent = "در حال آزمون...";
        try {
          const result = await callProvider(profile, "فقط عبارت CONNECTION_OK را برگردان.", {
            maxTokens: 24,
            siteOrigin: location.origin
          });
          setStatus("providerVaultStatus", "اتصال " + profile.label + " موفق بود · " + result.latencyMs.toLocaleString("fa-IR") + " میلی‌ثانیه.");
        } catch (error) {
          setStatus("providerVaultStatus", error instanceof Error ? error.message : "آزمون اتصال ناموفق بود.");
        } finally {
          testButton.disabled = false;
          testButton.textContent = "آزمون اتصال";
          refreshVaultTimer();
        }
      }
      if (removeButton) {
        const profile = profileById(removeButton.dataset.providerRemove);
        if (!profile || !vaultUnlocked || !window.confirm("اتصال «" + profile.label + "» از خزانه محلی حذف شود؟")) return;
        try {
          await persistProviderProfiles(vaultProfiles.filter(item => item.id !== profile.id));
          setStatus("providerVaultStatus", "اتصال حذف شد.");
        } catch (error) {
          setStatus("providerVaultStatus", error instanceof Error ? error.message : "حذف اتصال ناموفق بود.");
        }
      }
    });

    $("#vaultLockButton").addEventListener("click", () => lockProviderVault());
    const deleteVault = async () => {
      if (!window.confirm("تمام اتصال‌های رمز‌شده این مرورگر برای همیشه حذف شوند؟ این کار قابل بازگشت نیست.")) return;
      try {
        await deleteEncryptedVault();
        vaultEncryptedRecord = null;
        lockProviderVault("خزانه محلی حذف شد.");
        showVaultPanels();
      } catch (error) {
        setStatus("providerVaultStatus", error instanceof Error ? error.message : "حذف خزانه ناموفق بود.");
      }
    };
    $("#vaultDeleteButton").addEventListener("click", deleteVault);
    $("#vaultDeleteLocked").addEventListener("click", deleteVault);

    $("#compareProviders").addEventListener("click", async () => {
      const prompt = $("#comparePrompt").value.trim();
      const first = profileById($("#compareProviderA").value);
      const second = profileById($("#compareProviderB").value);
      if (!vaultUnlocked || !prompt || prompt.length > 1500 || !first || !second || first.id === second.id) {
        setStatus("compareStatus", "یک متن و دو اتصال متفاوت انتخاب کن.");
        return;
      }
      if (!window.confirm("این متن به دو ارائه‌دهنده جداگانه ارسال می‌شود و هر دو درخواست ممکن است هزینه داشته باشند. ادامه می‌دهی؟")) return;
      const button = $("#compareProviders");
      button.disabled = true;
      setStatus("compareStatus", "هر دو مدل در حال پاسخ‌گویی هستند...");
      $("#compareResults").replaceChildren();
      const outcomes = await Promise.allSettled([
        callProvider(first, prompt, { maxTokens: 600, siteOrigin: location.origin }),
        callProvider(second, prompt, { maxTokens: 600, siteOrigin: location.origin })
      ]);
      for (let index = 0; index < outcomes.length; index += 1) {
        const profile = index === 0 ? first : second;
        const outcome = outcomes[index];
        const card = document.createElement("article");
        card.className = "provider-result-card";
        const title = document.createElement("strong");
        title.textContent = profile.label + " · " + profile.model;
        const body = document.createElement("p");
        if (outcome.status === "fulfilled") {
          body.textContent = outcome.value.text;
          const timing = document.createElement("small");
          timing.textContent = "زمان پاسخ: " + outcome.value.latencyMs.toLocaleString("fa-IR") + " میلی‌ثانیه";
          card.append(title, timing, body);
        } else {
          body.textContent = outcome.reason instanceof Error ? outcome.reason.message : "پاسخ دریافت نشد.";
          card.append(title, body);
        }
        $("#compareResults").append(card);
      }
      setStatus("compareStatus", "مقایسه تمام شد. زمان پاسخ جایگزین کیفیت، دقت یا هزینه واقعی نیست.");
      button.disabled = false;
      refreshVaultTimer();
    });

    $("#chatMode").addEventListener("change", updateChatModeUI);
    window.addEventListener("pagehide", () => lockProviderVault("برای امنیت، با خروج از صفحه خزانه قفل شد."));
    initializeProviderVault();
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

  async function askHubRelay(message) {
    const response = await fetch(RELAY_API, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        message,
        consent: { public_query_processing: true }
      })
    });
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok) {
      if (response.status === 404 || response.status === 503 || payload.fallback_available === true) {
        throw new Error("اتصال HUB محلی در این لحظه در دسترس نیست یا هنوز در این محیط فعال نشده است. برای ارسال به دستیار عمومی سایت، موتور پاسخ‌گویی را خودت تغییر بده و این پرسش را دوباره با تأیید جداگانه بفرست.");
      }
      throw new Error(payload.error?.message || "ارسال پرسش به HUB ناموفق بود.");
    }
    const requestId = payload.request_id;
    const pollCredential = payload.poll_credential;
    if (response.status !== 202 ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId || "") ||
        typeof pollCredential !== "string" ||
        !/^[A-Za-z0-9_-]{40,64}$/.test(pollCredential)) {
      throw new Error("پاسخ اولیه اتصال HUB معتبر نیست.");
    }

    const deadline = Date.now() + RELAY_MAX_WAIT_MS;
    while (Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, RELAY_POLL_INTERVAL_MS));
      const pollResponse = await fetch(RELAY_API + "/" + encodeURIComponent(requestId), {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error",
        headers: {
          "Accept": "application/json",
          "X-Relay-Poll-Credential": pollCredential
        }
      });
      let result = {};
      try { result = await pollResponse.json(); } catch {}
      if (!pollResponse.ok || result.request_id !== requestId) {
        throw new Error("وضعیت درخواست HUB قابل تأیید نیست؛ برای حفظ امنیت، پردازش متوقف شد.");
      }
      if (result.status === "completed") {
        if (typeof result.response_text !== "string" || !result.response_text.trim()) {
          throw new Error("HUB پاسخ متنی معتبری برنگرداند.");
        }
        const sources = Array.isArray(result.sources)
          ? result.sources.slice(0, 5).map(source => ({
              title: source?.title,
              href: source?.url
            }))
          : [];
        return { text: result.response_text, sources };
      }
      if (result.status === "expired") {
        throw new Error("مهلت پردازش درخواست در HUB تمام شد. پیام به سرویس دیگری منتقل نشده است.");
      }
      if (result.status !== "pending") {
        throw new Error("وضعیت بازگشتی HUB شناخته‌شده نیست.");
      }
    }
    throw new Error("زمان انتظار برای HUB به پایان رسید. پیام به سرویس دیگری منتقل نشده است.");
  }


  function setupChat() {
    updateChatModeUI();
    $("#chatMode").addEventListener("change", () => {
      $("#chatConsent").checked = false;
      updateChatModeUI();
    });
    $("#chatForm").addEventListener("submit", async event => {
      event.preventDefault();
      const input = $("#chatInput");
      const message = input.value.trim();
      const submit = $('button[type="submit"]', event.currentTarget);
      const mode = $("#chatMode").value;
      const personal = mode === "personal";
      const hub = mode === "hub";
      const selectedProfile = personal ? profileById($("#chatProviderSelect").value) : null;
      if (!message || !$("#chatConsent").checked || submit.disabled) {
        setStatus("chatStatus", "برای ارسال پیام، متن و تأیید مقصد داده لازم است.");
        return;
      }
      if (personal && (!vaultUnlocked || !selectedProfile)) {
        setStatus("chatStatus", "ابتدا خزانه را باز کن و یک اتصال را انتخاب کن.");
        go("providers");
        return;
      }
      submit.disabled = true;
      setStatus("chatStatus", personal
        ? "در حال ارسال مستقیم به مدل شخصی..."
        : hub
          ? "در حال ارسال پرسش عمومی به HUB محلی..."
          : "در حال دریافت پاسخ مستند...");
      addMessage(message, "user");
      try {
        if (personal) {
          const result = await callProvider(selectedProfile, message, {
            maxTokens: 600,
            siteOrigin: location.origin
          });
          addMessage(result.text, "assistant");
          setStatus("chatStatus", "پاسخ از " + selectedProfile.label + " دریافت شد · " + result.latencyMs.toLocaleString("fa-IR") + " میلی‌ثانیه. درخواست مستقیماً به ارائه‌دهنده فرستاده شد.");
          refreshVaultTimer();
        } else if (hub) {
          const result = await askHubRelay(message);
          addMessage(result.text, "assistant", result.sources);
          setStatus("chatStatus", "پاسخ از HUB محلی دریافت شد. فقط همین پرسش پردازش شد و تاریخچه به HUB ارسال نشد.");
        } else {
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
        }
        input.value = "";
      } catch (error) {
        addMessage("در حال حاضر پاسخ دریافت نشد. " + (error instanceof Error ? error.message : "اتصال را بررسی کن."), "assistant");
        setStatus("chatStatus", error instanceof Error ? error.message : "درخواست ناموفق بود؛ دوباره تلاش کن.");
      } finally {
        $("#chatConsent").checked = false;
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
    setupProviderVault();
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