import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const [html, css, app, core, worker, audit, home, tools, privacy] = await Promise.all([
  "ai-workspace.html",
  "assets/css/ai-workspace.css",
  "assets/js/workspace-studio.js",
  "assets/js/workspace-studio-core.mjs",
  "sw.js",
  "scripts/site-accessibility-e2e.cjs",
  "index.html",
  "tools.html",
  "privacy.html"
].map(read));

test("AI Workspace exposes the local Prompt Studio, session shelf and keyboard command palette", () => {
  assert.match(html, /data-go="prompts"/);
  assert.match(html, /data-go="sessions"/);
  assert.match(html, /data-panel="prompts"/);
  assert.match(html, /data-panel="sessions"/);
  assert.match(html, /id="commandDialog"/);
  assert.match(html, /id="promptCreateForm"/);
  assert.match(html, /id="sessionList"/);
  assert.match(html, /id="saveChatSession"/);
  assert.match(html, /id="exportChatSession"/);
  assert.match(html, /type="module" src="\.\/assets\/js\/workspace-studio\.js"/);
});

test("Prompt Studio uses versioned local storage with bounded JSON import/export", () => {
  assert.match(core, /PROMPT_STORAGE_KEY = "mr-siavash-ai\.prompts\.v1"/);
  assert.match(core, /MAX_PROMPTS = 60/);
  assert.match(core, /MAX_PROMPT_BYTES = 100 \* 1024/);
  assert.match(core, /PROMPT_SCHEMA = "mr-siavash-ai-prompt-library"/);
  assert.match(app, /localStorage\.setItem\(key/);
  assert.match(app, /writeLocalList\(PROMPT_STORAGE_KEY/);
  assert.match(app, /parsePromptImport/);
  assert.match(app, /serializePromptExport/);
  assert.match(app, /mergePrompts/);
});

test("local session shelf is explicit, bounded, and has deletion and Markdown export", () => {
  assert.match(core, /SESSION_STORAGE_KEY = "mr-siavash-ai\.sessions\.v1"/);
  assert.match(core, /MAX_SESSIONS = 20/);
  assert.match(core, /MAX_MESSAGES = 40/);
  assert.match(core, /SESSION_SCHEMA = "mr-siavash-ai-local-sessions"/);
  assert.match(app, /saveCurrentSession/);
  assert.match(app, /sessionToMarkdown/);
  assert.match(app, /clearAllSessions/);
  assert.match(app, /dataset\.sessionDelete/);
  assert.match(app, /#clearAllSessions/);
  assert.match(html, /ذخیره‌سازی محلی این قابلیت‌ها رمزنگاری‌شده نیست/);
  assert.match(privacy, /کتابخانه پرامپت و جلسه‌های ذخیره‌شده/);
});

test("workspace interactions render untrusted text with textContent, never executable HTML", () => {
  assert.match(app, /title\.textContent = prompt\.title/);
  assert.match(app, /bubble\.textContent = message\.content/);
  assert.match(app, /preview\.textContent =/);
  assert.doesNotMatch(app, /innerHTML|insertAdjacentHTML|document\.write|eval\(|new Function/);
  assert.doesNotMatch(app, /\bfetch\s*\(/);
});

test("keyboard command palette supports Ctrl/Meta+K, Escape and arrow navigation", () => {
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(app, /event\.ctrlKey \|\| event\.metaKey/);
  assert.match(app, /event\.key\.toLowerCase\(\) === "k"/);
  assert.match(app, /event\.key === "ArrowDown"/);
  assert.match(app, /event\.key === "ArrowUp"/);
  assert.match(app, /addEventListener\("cancel"/);
  assert.match(app, /\.showModal\(\)/);
  assert.ok(app.startsWith("import {"));
  assert.ok(app.includes('from "./workspace-studio-core.mjs";'));
});

test("new visual route is responsive and respects motion preferences", () => {
  assert.match(css, /\.studio-hero/);
  assert.match(css, /\.prompt-grid/);
  assert.match(css, /\.session-grid/);
  assert.match(css, /\.command-dialog/);
  assert.match(css, /@media\(max-width:720px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /:focus-visible/);
});

test("the workspace is discoverable and its interactive modules are available offline", () => {
  assert.match(home, /href="\.\/ai-workspace\.html">ورود به AI Workspace/);
  assert.match(tools, /href="\.\/ai-workspace\.html">ورود به AI Workspace/);
  for (const asset of [
    '"./ai-workspace.html"',
    '"./assets/css/ai-workspace.css"',
    '"./assets/js/ai-workspace.js"',
    '"./assets/js/provider-vault-core.mjs"',
    '"./assets/js/workspace-studio-core.mjs"',
    '"./assets/js/workspace-studio.js"'
  ]) assert.ok(worker.includes(asset), asset);
  assert.match(worker, /CACHE_NAME = CACHE_PREFIX \+ "v79"/);
  assert.match(worker, /new URL\("\.\/ai-workspace\.html", scopeUrl\)/);
  assert.match(audit, /"ai-workspace\.html"/);
  assert.match(audit, /workspaceStudioCoreCached/);
});
