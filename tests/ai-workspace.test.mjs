import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { supportAvailabilityAllowed } from "../support-tickets.mjs";

const html = await readFile(new URL("../ai-workspace.html", import.meta.url), "utf8");
const css = await readFile(new URL("../assets/css/ai-workspace.css", import.meta.url), "utf8");
const js = await readFile(new URL("../assets/js/ai-workspace.js", import.meta.url), "utf8");
const providerCore = await readFile(new URL("../assets/js/provider-vault-core.mjs", import.meta.url), "utf8");
const home = await readFile(new URL("../index.html", import.meta.url), "utf8");
const tools = await readFile(new URL("../tools.html", import.meta.url), "utf8");
const audit = await readFile(new URL("../scripts/site-accessibility-e2e.cjs", import.meta.url), "utf8");
const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("AI workspace is Persian RTL, private from indexing, and uses a restrictive script policy", () => {
  assert.match(html, /<html lang="fa" dir="rtl">/);
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /object-src 'none'/);
  assert.doesNotMatch(html, /frame-ancestors/);
  assert.match(html, /style-src 'self' https:\/\/fonts\.googleapis\.com/);
  assert.match(html, /font-src 'self' https:\/\/fonts\.gstatic\.com/);
  assert.match(html, /connect-src 'self' https:\/\/mr-siavash-ai-gateway\.mrsiavashirbot\.workers\.dev/);
  assert.match(html, /assets\/css\/ai-workspace\.css/);
  assert.match(html, /assets\/js\/ai-workspace\.js/);
  assert.match(html, /data-page="ai-workspace"/);
  assert.match(html, /assets\/css\/public-design-system\.css/);
  assert.match(html, /assets\/js\/main\.js/);
  assert.match(html, /class="site-header"/);
  assert.match(html, /id="mainNav"/);
  assert.match(html, /id="themeToggle"/);
  assert.match(html, /class="site-footer"/);
  assert.doesNotMatch(js, /mrsiavash-ai-workspace-theme/);
  assert.match(css, /--violet:var\(--accent\)/);
});

test("workspace navigation includes all requested tool categories", () => {
  const labels = [
    "خانه", "چت هوشمند", "چت صوتی", "مدیریت حساب کاربری", "جست‌وجوی هوشمند",
    "تولید متن", "دستیار اسناد", "تولید تصویر", "ویرایشگر تصویر", "تولید ویدیو",
    "متحرک‌سازی تصویر", "آهنگسازی موسیقی", "دستیار ترانه‌سرا", "تبدیل متن به گفتار",
    "تشخیص آهنگ از ویدیو", "جست‌وجو و پخش آهنگ", "سازنده وب‌سایت", "ابزارهای توسعه"
  ];
  for (const label of labels) assert.ok(html.includes(">" + label + "<"), "missing workspace item: " + label);
  assert.match(html, /data-go="imageGenerate"/);
  assert.match(html, /data-go="musicSearch"/);
  assert.match(html, /data-go="websiteBuilder"/);
});

test("workspace entry is linked from the public homepage and tools directory", () => {
  assert.match(home, /href="\.\/ai-workspace\.html">ورود مهمان به AI Workspace/);
  assert.match(tools, /href="\.\/ai-workspace\.html">ورود به AI Workspace/);
  assert.match(tools, /ورود به AI Workspace/);
});

test("chat sends only the current question after explicit consent", () => {
  assert.match(html, /id="chatConsent" type="checkbox" required/);
  assert.ok(js.includes('!$("#chatConsent").checked'));
  assert.match(js, /body: JSON\.stringify\(\{ message \}\)/);
  assert.match(js, /credentials: "omit"/);
  assert.doesNotMatch(js, /chatHistory|conversationHistory|mr-siavash-chat-history/i);
  assert.match(html, /فقط همین پرسش/);
});

test("HUB relay is a separate consent-gated mode and keeps the poll credential in memory only", () => {
  assert.match(html, /<option value="hub">HUB محلی/);
  assert.match(js, /public_query_processing: true/);
  assert.match(js, /X-Relay-Poll-Credential/);
  assert.match(js, /credentials: "omit"/);
  assert.match(js, /redirect: "error"/);
  assert.match(js, /RELAY_MAX_WAIT_MS = 85000/);
  assert.match(js, /HUB آفلاین یا غیرفعال باشد، پیام خودکار به سرویس دیگری فرستاده نمی‌شود/);
  assert.match(js, /اتصال HUB محلی در این لحظه در دسترس نیست/);
  assert.match(js, /\$\("#chatConsent"\)\.checked = false/);
  assert.doesNotMatch(js, /pollCredential[^\n]*localStorage|localStorage[^\n]*pollCredential/i);
});

test("local search validates and bounds the same-origin knowledge index", () => {
  assert.match(js, /search-index\.json/);
  assert.match(js, /160 \* 1024/);
  assert.match(js, /mr-siavash-ai-search-index/);
  assert.match(js, /url\.origin !== location\.origin/);
  assert.match(js, /textContent = result\.item\.title/);
});

test("document helper accepts only bounded local text formats and does not upload", () => {
  assert.match(html, /accept="\.txt,\.md,\.csv,\.json/);
  assert.match(js, /MAX_DOCUMENT_BYTES = 1024 \* 1024/);
  assert.match(js, /file\.text\(\)/);
  assert.doesNotMatch(js, /FormData|\/upload|\/attachments/i);
});

test("image editor is local, bounded, and exports a PNG from canvas", () => {
  assert.match(html, /accept="image\/png,image\/jpeg,image\/webp"/);
  assert.match(js, /MAX_IMAGE_BYTES = 6 \* 1024 \* 1024/);
  assert.match(js, /createImageBitmap\(file\)/);
  assert.match(js, /20000000/);
  assert.match(js, /canvas\.toBlob/);
});

test("speech output uses browser speech synthesis without claiming microphone input", () => {
  assert.match(js, /window\.speechSynthesis/);
  assert.match(js, /SpeechSynthesisUtterance/);
  assert.match(html, /ورودی صوتی و مکالمه دوطرفه هنوز متصل نیست/);
  assert.doesNotMatch(js, /getUserMedia|MediaRecorder/);
});

test("website builder escapes user text and renders a sandboxed static preview", () => {
  assert.match(js, /function escapeHtml/);
  assert.match(js, /escapeHtml\(\$\("#siteTitleInput"\)\.value/);
  assert.match(html, /<iframe[^>]+sandbox=""/);
  assert.match(js, /URL\.createObjectURL\(blob\)/);
  assert.doesNotMatch(js, /eval\(|new Function|allow-scripts/);
});

test("unavailable capabilities are clearly routed to the not-connected state", () => {
  for (const key of ["generateText", "imageGenerate", "videoGenerate", "animateImage", "musicGenerate", "lyrics", "audioIdentify", "musicSearch"]) {
    assert.match(js, new RegExp(key + ": \\["));
  }
  assert.match(html, /در انتظار اتصال سرویس/);
  assert.match(js, /خروجی ساختگی تولید نمی‌کند/);
});

test("no fake account registration or password collection is shown", () => {
  assert.match(html, /در حال حاضر به‌عنوان مهمان وارد شده‌ای/);
  assert.match(html, /ورود، ثبت‌نام و بازیابی حساب پس از انتخاب/);
  const accountStart = html.indexOf('data-panel="account"');
  const accountEnd = html.indexOf('data-panel="search"', accountStart);
  const accountPanel = html.slice(accountStart, accountEnd);
  assert.doesNotMatch(accountPanel, /type="password"|type="email"|name="password"/i);
  assert.match(html, /id="vaultCreatePass" type="password"/);
  assert.match(html, /id="providerApiKey" type="password"/);
});

test("all workspace IDs are unique and static JS selectors resolve", () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, "duplicate IDs found");
  const available = new Set(ids);
  for (const [, id] of js.matchAll(/\$\("#([A-Za-z][A-Za-z0-9_-]*)"\)/g)) {
    assert.ok(available.has(id), "missing DOM id: " + id);
  }
});

test("layout supports mobile navigation, visible focus, and reduced motion", () => {
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /forced-colors:active/);
  assert.match(html, /id="sidebarScrim"/);
  assert.match(html, /aria-hidden="true"><\/span>/);
  assert.ok(css.includes("inset-inline-start:0;inset-inline-end:auto;inset-block-start:var(--site-header-height);inset-block-end:0;width:min(310px,88vw)"));
  assert.ok(css.includes("transform:none;visibility:hidden;opacity:0;pointer-events:none;"));
  assert.ok(js.includes('sidebar.setAttribute("inert", "")'));
  assert.ok(js.includes('speech.addEventListener("voiceschanged", refresh)'));
  assert.match(html, /aria-live="polite"/);
});

test("workspace route is included in the Chromium accessibility audit", () => {
  assert.match(audit, /"ai-workspace\.html"/);
});

test("support readiness check runs only on the canonical GitHub Pages origin", () => {
  assert.equal(supportAvailabilityAllowed("https://mrsiavasshirbot.github.io"), true);
  assert.equal(supportAvailabilityAllowed("http://127.0.0.1:4174"), false);
  assert.equal(supportAvailabilityAllowed("http://localhost:3000"), false);
  assert.equal(supportAvailabilityAllowed("https://preview.example"), false);
});

test("AI workspace static shell and navigation are part of offline cache v109", () => {
  assert.ok(sw.includes('CACHE_NAME = CACHE_PREFIX + "v109"'));
  assert.ok(sw.includes('"./ai-workspace.html"'));
  assert.ok(sw.includes('"./assets/css/ai-workspace.css"'));
  assert.ok(sw.includes('"./assets/js/ai-workspace.js"'));
  assert.ok(sw.includes('"./assets/js/provider-vault-core.mjs"'));
  assert.ok(sw.includes('"./assets/js/workspace-studio-core.mjs"'));
  assert.ok(sw.includes('"./assets/js/workspace-studio.js"'));
  assert.ok(sw.includes('new URL("./ai-workspace.html", scopeUrl)'));
  assert.match(audit, /aiWorkspaceHtmlCached/);
  assert.match(audit, /aiWorkspaceCssCached/);
  assert.match(audit, /aiWorkspaceJsCached/);
  assert.match(audit, /providerVaultCoreCached/);
  assert.match(audit, /workspaceStudioCoreCached/);
  assert.match(audit, /workspaceStudioJsCached/);
});;

test("provider manager supports Gemini, Groq and OpenRouter through a separate core module", () => {
  assert.match(html, /data-go="providers"/);
  assert.match(html, /data-panel="providers"/);
  assert.match(html, /type="module" src="\.\/assets\/js\/ai-workspace\.js"/);
  assert.match(js, /from "\.\/provider-vault-core\.mjs"/);
  assert.match(providerCore, /generativelanguage\.googleapis\.com\/v1beta\/interactions/);
  assert.match(providerCore, /api\.groq\.com\/openai\/v1\/chat\/completions/);
  assert.match(providerCore, /openrouter\.ai\/api\/v1\/chat\/completions/);
  assert.doesNotMatch(providerCore, /api\.openai\.com/);
});

test("provider secrets are encrypted in IndexedDB and never sent to the project Gateway", () => {
  assert.match(js, /indexedDB\.open\(VAULT_DB_NAME/);
  assert.match(js, /writeEncryptedVault\(nextRecord\)/);
  assert.match(providerCore, /AES-GCM-256/);
  assert.match(providerCore, /PBKDF2-SHA256/);
  assert.match(providerCore, /credentials: "omit"/);
  assert.match(providerCore, /redirect: "error"/);
  assert.match(html, /خزانه محلی/);
  assert.match(html, /در برابر افزونه مخرب/);
  assert.match(html, /هزینه/);
  assert.match(html, /مستقیماً به ارائه‌دهنده/);
  assert.doesNotMatch(js, /localStorage\.setItem\([^\n]*apiKey/i);
});

test("provider chats and comparisons require explicit consent and two separate profiles", () => {
  assert.match(html, /id="chatMode"/);
  assert.match(html, /id="chatConsent" type="checkbox" required/);
  assert.match(html, /id="providerRiskConsent" type="checkbox" required/);
  assert.match(html, /id="compareProviders"/);
  assert.match(js, /callProvider\(selectedProfile, message/);
  assert.match(js, /Promise\.allSettled/);
  assert.match(js, /هر دو درخواست ممکن است هزینه داشته باشند/);
});

test("provider vault has an inactivity timeout and page-exit lock", () => {
  assert.match(js, /VAULT_IDLE_MS = 10 \* 60 \* 1000/);
  assert.match(js, /lockProviderVault\("برای امنیت، با خروج از صفحه خزانه قفل شد\."/);
  assert.match(js, /vaultCryptoKey = null/);
  assert.match(js, /vaultProfiles = \[\]/);
});
