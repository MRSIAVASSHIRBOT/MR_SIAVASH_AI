"use strict";

const CACHE_PREFIX = "mr-siavash-ai-shell-";
const CACHE_NAME = CACHE_PREFIX + "v109";
const MAX_MODULE_REGISTRY_BYTES = 64 * 1024;
const SHELL_FILES = ["./legacy-app.html","./ai-workspace.html","./assets/css/ai-workspace.css","./assets/js/ai-workspace.js","./assets/js/provider-vault-core.mjs","./assets/js/workspace-studio-core.mjs","./assets/js/workspace-studio.js","./agent.html","./assets/css/public-design-system.css","./assets/css/site-wide-rebuild.css", "./assets/css/discipline-pages.css","./assets/css/home-experience.css","./assets/css/home-editorial-renewal.css","./assets/js/home-experience.js","./assets/css/visual-themes.css","./site-map.html","./og-image.svg","./assets/js/site-experience.js","./agent-index.json","./llms.txt","./.well-known/agent-interface.json","./learn.html","./projects.html","./knowledge.html","./contact.html","./404.html","./research.html","./ai-engineering.html","./software-engineering.html","./cybersecurity.html","./lab.html","./identity.html","./tools.html","./json-workbench.html","./assets/css/json-workbench.css","./assets/js/json-workbench.js","./assets/js/json-workbench-core.mjs","./content.html","./assets/css/content.css","./assets/js/content.js","./assets/css/tools.css","./assets/js/tools.js","./assets/css/style.css","./assets/css/design-tokens.css","./assets/css/site-visual-system.css","./assets/css/site-visual-compact.css","./assets/css/workspace-visual-system.css","./assets/css/privacy.css","./assets/js/main.js","./assets/js/visual-themes.js","./assets/js/site-navigation.js","./assets/js/environment-navigation.js","./assets/js/project-catalog.js","./assets/css/site-navigation.css","./assets/css/project-catalog.css","./project-catalog.json","./assets/js/ecosystem-status.js","./", "./index.html", "./styles.css", "./experience.css", "./studio.css", "./foundation.css", "./experience-next.css", "./atelier.css", "./field-notes.css", "./brand-refresh.css", "./editorial-rebuild.css", "./ui-sounds.js", "./app-router.js",
  "./app-storage.js", "./app.js", "./site-search.js", "./search-index.json", "./python.html", "./kali-linux.html", "./python-course.css", "./python-course.js", "./academy.html", "./academy.css", "./assets/css/academy-visual-fix.css", "./assets/css/route-theme-matrix.css", "./assets/js/route-theme-mode.js", "./academy.js", "./academy-progress.mjs", "./academy-backup.mjs", "./academy-guides.mjs", "./academy-assessments.mjs", "./academy-report.mjs", "./academy-assessment-export.mjs", "./academy-portfolio.mjs", "./academy-achievements.mjs", "./academy-tutor.js", "./academy-practice.mjs", "./academy-practice.js", "./academy-runner.html", "./academy-content-studio.html", "./academy-content-studio.js", "./academy-content-studio-core.mjs", "./bounded-json.js", "./support.js", "./support-tickets.mjs", "./support.css", "./privacy.html", "./favicon.svg", "./manifest.webmanifest", "./modules.json", "./studio.html", "./studio-portfolio.css", "./studio-portfolio.js", "./subtitle-studio.html", "./subtitle-studio.css", "./subtitle-studio.js", "./ai-academy/index.html","./ai-academy/boot.js","./ai-academy/assets/academy-styles.css.gz.b64","./ai-academy/assets/academy-app.js.gz.b64","./ai-academy/assets/academy-app-tail-19.b64","./ai-academy/assets/academy-app-tail-20.b64","./ai-academy/assets/academy-app-tail-21-23.b64","./subtitle-studio-core.mjs"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const urls = SHELL_FILES.map(path => new URL(path, self.registration.scope).href);
    // The app depends on every shell resource, especially modules.json. Do not
    // activate a worker whose offline shell is incomplete.
    await cache.addAll(urls);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function isCacheableModuleRegistry(response) {
  if (!response || !response.ok) return false;
  const contentType = response.headers && response.headers.get("content-type") || "";
  if (!/^application\/(?:json|[a-z0-9.+-]+\+json)(?:\s*;|$)/i.test(contentType)) return false;

  const declaredLength = response.headers && response.headers.get("content-length");
  if (declaredLength !== null && declaredLength !== undefined &&
      /^\d+$/.test(declaredLength) && Number(declaredLength) > MAX_MODULE_REGISTRY_BYTES) {
    return false;
  }

  try {
    let payload;
    const body = response.clone().body;
    if (body && typeof body.getReader === "function") {
      const reader = body.getReader();
      const chunks = [];
      let totalBytes = 0;
      try {
        while (true) {
          const result = await reader.read();
          if (result.done) break;
          totalBytes += result.value.byteLength;
          if (totalBytes > MAX_MODULE_REGISTRY_BYTES) {
            try { await reader.cancel(); } catch (error) { /* The stream may already be closed. */ }
            return false;
          }
          chunks.push(result.value);
        }
      } finally {
        if (typeof reader.releaseLock === "function") reader.releaseLock();
      }
      const bytes = new Uint8Array(totalBytes);
      let offset = 0;
      chunks.forEach(chunk => {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      });
      payload = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } else {
      payload = await response.clone().text();
      if (new TextEncoder().encode(payload).byteLength > MAX_MODULE_REGISTRY_BYTES) return false;
    }

    const registry = JSON.parse(payload);
    const keys = registry && typeof registry === "object" && !Array.isArray(registry)
      ? Object.keys(registry).sort()
      : [];
    return keys.length === 3 &&
      keys[0] === "modules" && keys[1] === "schema" && keys[2] === "version" &&
      registry.schema === "mr-siavash-ai-module-registry" &&
      registry.version === 1 &&
      Array.isArray(registry.modules) &&
      registry.modules.length >= 1 && registry.modules.length <= 50;
  } catch (error) {
    return false;
  }
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);
  const scopeUrl = new URL(self.registration.scope);
  if (requestUrl.origin !== scopeUrl.origin || !requestUrl.pathname.startsWith(scopeUrl.pathname) || requestUrl.search) return;

  if (request.mode === "navigate") {
    const indexUrl = new URL("./index.html", scopeUrl).href;
    const navigationTargets = [
      { requestUrl: new URL("./ai-academy/", scopeUrl).href, cacheUrl: new URL("./ai-academy/index.html", scopeUrl).href },
      { requestUrl: new URL("./ai-academy/index.html", scopeUrl).href, cacheUrl: new URL("./ai-academy/index.html", scopeUrl).href },
      { requestUrl: new URL("./legacy-app.html", scopeUrl).href, cacheUrl: new URL("./legacy-app.html", scopeUrl).href },
      { requestUrl: new URL("./ai-workspace.html", scopeUrl).href, cacheUrl: new URL("./ai-workspace.html", scopeUrl).href },
      { requestUrl: new URL("./agent.html", scopeUrl).href, cacheUrl: new URL("./agent.html", scopeUrl).href },
      { requestUrl: new URL("./learn.html", scopeUrl).href, cacheUrl: new URL("./learn.html", scopeUrl).href },
      { requestUrl: new URL("./projects.html", scopeUrl).href, cacheUrl: new URL("./projects.html", scopeUrl).href },
      { requestUrl: new URL("./knowledge.html", scopeUrl).href, cacheUrl: new URL("./knowledge.html", scopeUrl).href },
      { requestUrl: new URL("./contact.html", scopeUrl).href, cacheUrl: new URL("./contact.html", scopeUrl).href },
      { requestUrl: new URL("./identity.html", scopeUrl).href, cacheUrl: new URL("./identity.html", scopeUrl).href },
      { requestUrl: new URL("./research.html", scopeUrl).href, cacheUrl: new URL("./research.html", scopeUrl).href },
      { requestUrl: new URL("./ai-engineering.html", scopeUrl).href, cacheUrl: new URL("./ai-engineering.html", scopeUrl).href },
      { requestUrl: new URL("./software-engineering.html", scopeUrl).href, cacheUrl: new URL("./software-engineering.html", scopeUrl).href },
      { requestUrl: new URL("./cybersecurity.html", scopeUrl).href, cacheUrl: new URL("./cybersecurity.html", scopeUrl).href },
      { requestUrl: new URL("./lab.html", scopeUrl).href, cacheUrl: new URL("./lab.html", scopeUrl).href },
      { requestUrl: new URL("./tools.html", scopeUrl).href, cacheUrl: new URL("./tools.html", scopeUrl).href },
      { requestUrl: new URL("./json-workbench.html", scopeUrl).href, cacheUrl: new URL("./json-workbench.html", scopeUrl).href },
      { requestUrl: new URL("./content.html", scopeUrl).href, cacheUrl: new URL("./content.html", scopeUrl).href },
      { requestUrl: new URL("./privacy.html", scopeUrl).href, cacheUrl: new URL("./privacy.html", scopeUrl).href },
      { requestUrl: new URL("./404.html", scopeUrl).href, cacheUrl: new URL("./404.html", scopeUrl).href },
      { requestUrl: new URL("./research.html", scopeUrl).href, cacheUrl: new URL("./research.html", scopeUrl).href },
      { requestUrl: new URL("./ai-engineering.html", scopeUrl).href, cacheUrl: new URL("./ai-engineering.html", scopeUrl).href },
      { requestUrl: new URL("./software-engineering.html", scopeUrl).href, cacheUrl: new URL("./software-engineering.html", scopeUrl).href },
      { requestUrl: new URL("./cybersecurity.html", scopeUrl).href, cacheUrl: new URL("./cybersecurity.html", scopeUrl).href },
      { requestUrl: new URL("./lab.html", scopeUrl).href, cacheUrl: new URL("./lab.html", scopeUrl).href },
      { requestUrl: new URL("./tools.html", scopeUrl).href, cacheUrl: new URL("./tools.html", scopeUrl).href },
      { requestUrl: new URL("./", scopeUrl).href, cacheUrl: indexUrl },
      { requestUrl: indexUrl, cacheUrl: indexUrl },
      { requestUrl: new URL("./python.html", scopeUrl).href, cacheUrl: new URL("./python.html", scopeUrl).href },
      { requestUrl: new URL("./kali-linux.html", scopeUrl).href, cacheUrl: new URL("./kali-linux.html", scopeUrl).href },
      { requestUrl: new URL("./academy.html", scopeUrl).href, cacheUrl: new URL("./academy.html", scopeUrl).href },
      { requestUrl: new URL("./academy-content-studio.html", scopeUrl).href, cacheUrl: new URL("./academy-content-studio.html", scopeUrl).href },
      { requestUrl: new URL("./studio.html", scopeUrl).href, cacheUrl: new URL("./studio.html", scopeUrl).href },
      { requestUrl: new URL("./subtitle-studio.html", scopeUrl).href, cacheUrl: new URL("./subtitle-studio.html", scopeUrl).href }
    ];
    const target = navigationTargets.find(item => item.requestUrl === requestUrl.href);
    if (!target) return;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const contentType = response && response.headers.get("content-type") || "";
        if (response.ok && contentType.includes("text/html")) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(target.cacheUrl, response.clone());
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(target.cacheUrl)) ||
          new Response("نسخه آفلاین صفحه در دسترس نیست. یک‌بار با اتصال اینترنت وارد سایت شو.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
      }
    })());
    return;
  }

  const shellUrls = new Set(SHELL_FILES.map(path => new URL(path, scopeUrl).href));
  if (!shellUrls.has(requestUrl.href)) return;

  const moduleRegistryUrl = new URL("./modules.json", scopeUrl).href;
  if (requestUrl.href === moduleRegistryUrl) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const cachedIsValid = cached ? await isCacheableModuleRegistry(cached) : false;
      try {
        const response = await fetch(request);
        if (response && response.ok && await isCacheableModuleRegistry(response)) {
          try { await cache.put(request, response.clone()); }
          catch (error) { console.warn("Could not refresh cached module registry."); }
          return response;
        }
        return cachedIsValid ? cached : (response || new Response("", { status: 504, statusText: "Unavailable" }));
      } catch (error) {
        return cachedIsValid ? cached : new Response("", { status: 504, statusText: "Offline" });
      }
    })());
    return;
  }

  // Network-first keeps returning visitors on the latest published assets.
  // The cache is only a fallback when the network is unavailable.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        try { await cache.put(request, response.clone()); }
        catch (error) { console.warn("Could not refresh cached shell asset."); }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      return cached || new Response("", { status: 504, statusText: "Offline" });
    }
  })());
});
