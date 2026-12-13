"use strict";

const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");
const AXE_PATH = require.resolve("axe-core");

const ROOT = path.resolve(__dirname, "..");
const ROUTES = ["index.html", "site-map.html", "agent.html", "identity.html", "learn.html", "projects.html", "research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html", "knowledge.html", "contact.html", "404.html", "studio.html", "academy.html", "python.html", "privacy.html", "tools.html", "json-workbench.html", "content.html", "ai-workspace.html", "legacy-app.html", "academy-content-studio.html", "subtitle-studio.html"];
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2"
};

function createServer() {
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://127.0.0.1");
      if (url.pathname === "/__axe.min.js") {
        const axeSource = await fs.readFile(AXE_PATH);
        response.writeHead(200, {
          "Content-Type": "text/javascript; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff"
        });
        response.end(axeSource);
        return;
      }
      const pathname = decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname);
      const filePath = path.resolve(ROOT, "." + pathname);
      if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
        response.writeHead(403).end("Forbidden");
        return;
      }
      const body = await fs.readFile(filePath);
      response.writeHead(200, {
        "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      });
      response.end(body);
    } catch {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    }
  });
}

async function auditPage(page, route) {
  // Every route starts from the same mobile viewport; previous pages leave the
  // shared Playwright Page at desktop width after their own measurements.
  await page.setViewportSize({ width: 390, height: 844 });
  const pageErrors = [];
  const consoleErrors = [];
  let axeAuditRunning = false;
  const failedRequests = [];
  const failedResponses = [];
  const stylesheetResponses = [];
  const onPageError = error => pageErrors.push(error.message);
  const onConsole = message => {
    if (message.type() !== "error") return;
    const text = message.text();
    // axe-core uses temporary inline style probes during contrast checks.
    // The privacy page intentionally blocks inline styles via CSP, so ignore
    // only this scanner-generated warning while axe is executing. App errors
    // before and after the audit remain visible.
    if (axeAuditRunning && text.startsWith("Applying inline style violates")) return;
    consoleErrors.push(text);
  };
  const onRequestFailed = request => failedRequests.push({
    url: request.url(),
    failure: request.failure()?.errorText || "unknown"
  });
  const onResponse = response => {
    if (response.status() >= 400) {
      failedResponses.push({ url: response.url(), status: response.status() });
    }
    if (response.url().endsWith(".css")) {
      stylesheetResponses.push({ url: response.url(), status: response.status() });
    }
  };
  page.on("pageerror", onPageError);
  page.on("console", onConsole);
  page.on("requestfailed", onRequestFailed);
  page.on("response", onResponse);

  const response = await page.goto("http://127.0.0.1:4174/" + route, { waitUntil: "load", timeout: 20000 });
  if (!response || !response.ok()) throw new Error(route + ": page returned an unsuccessful response");
  // Scroll through reveal-on-view sections so axe measures the settled, fully revealed text rather than an in-progress opacity transition.
  await page.evaluate(async () => {
    const targets = [...document.querySelectorAll("[data-reveal]")];
    for (const target of targets) {
      target.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.waitForTimeout(350);

  // Exercise the grouped drawer only on routes that load the shared public navigation module.
  const hasSharedNavigation = await page.evaluate(() =>
    Boolean(document.querySelector("#menuToggle") && document.querySelector("#mainNav") &&
      [...document.scripts].some(script => script.src.includes("/assets/js/main.js")))
  );
  if (hasSharedNavigation) {
  const menuButton = page.locator("#menuToggle");
  await menuButton.click();
  try {
    await page.waitForFunction(() =>
      document.querySelector("#siteNavDrawer")?.classList.contains("is-open") === true
    , null, { timeout: 8000 });
  } catch {
    const state = await page.evaluate(() => ({
      drawer: Boolean(document.querySelector("#siteNavDrawer")),
      initialized: document.documentElement.classList.contains("site-navigation-ready"),
      toggleExpanded: document.querySelector("#menuToggle")?.getAttribute("aria-expanded"),
      navVisible: Boolean(document.querySelector("#mainNav")),
      bootstrap: typeof window.initSiteNavigation,
      opener: typeof window.openSiteNavigation,
      scripts: [...document.scripts].map(script => script.src).filter(Boolean),
      navigationStyles: [...document.querySelectorAll("link[rel=stylesheet]")].map(link => link.href).filter(url => url.includes("site-navigation"))
    }));
    throw new Error(route + ": grouped navigation did not open: " + JSON.stringify({
      state, pageErrors, consoleErrors, failedRequests, failedResponses, stylesheetResponses
    }));
  }
    const opened = await page.evaluate(() => {
      const drawer = document.querySelector("#siteNavDrawer");
      const links = drawer ? [...drawer.querySelectorAll("a[href]")] : [];
      return {
        visible: Boolean(drawer && drawer.classList.contains("is-open")),
        modal: drawer?.getAttribute("aria-modal") === "true",
        expanded: document.querySelector("#menuToggle")?.getAttribute("aria-expanded") === "true",
        hidden: drawer?.getAttribute("aria-hidden") === "true",
        linkCount: links.length,
        focusClose: document.activeElement?.classList.contains("site-nav-close") === true,
        activeElement: {
          tag: document.activeElement?.tagName || null,
          id: document.activeElement?.id || null,
          className: document.activeElement?.className?.toString?.() || null
        },
        closeControl: (() => {
          const close = drawer?.querySelector(".site-nav-close");
          if (!close) return null;
          const style = getComputedStyle(close);
          const rect = close.getBoundingClientRect();
          return { disabled: close.disabled, tabIndex: close.tabIndex, display: style.display,
            visibility: style.visibility, width: Math.round(rect.width), height: Math.round(rect.height),
            inert: Boolean(drawer.inert), ariaHidden: drawer.getAttribute("aria-hidden") };
        })(),
        groupedSections: drawer?.querySelectorAll(".site-nav-group").length || 0,
        drawerBounds: (() => {
          if (!drawer) return null;
          const rect = drawer.getBoundingClientRect();
          return { left: Math.round(rect.left), right: Math.round(rect.right), top: Math.round(rect.top), bottom: Math.round(rect.bottom) };
        })(),
        viewport: { width: window.innerWidth, height: window.innerHeight },
        documentWidth: document.documentElement.scrollWidth
      };
    });
    if (!opened.visible || !opened.modal || !opened.expanded || opened.hidden ||
        opened.linkCount < 15 || opened.groupedSections !== 4 || !opened.focusClose ||
        !opened.drawerBounds || opened.drawerBounds.left < -1 ||
        opened.drawerBounds.right > opened.viewport.width + 1 ||
        opened.drawerBounds.top < -1 || opened.drawerBounds.bottom > opened.viewport.height + 1 ||
        opened.documentWidth > opened.viewport.width + 1) {
      throw new Error(route + ": grouped navigation did not open with the expected accessible state: " +
        JSON.stringify(opened));
    }
    await page.keyboard.press("Shift+Tab");
    const wrapsToLast = await page.evaluate(() => {
      const drawer = document.querySelector("#siteNavDrawer");
      const last = [...drawer.querySelectorAll("a[href],button:not([disabled]),[tabindex]:not([tabindex='-1'])")]
        .filter(element => !element.hidden).at(-1);
      return document.activeElement === last;
    });
    if (!wrapsToLast) throw new Error(route + ": Shift+Tab escaped the navigation drawer focus trap");
    await page.keyboard.press("Tab");
    const wrapsToFirst = await page.evaluate(() =>
      document.activeElement?.classList.contains("site-nav-close") === true
    );
    if (!wrapsToFirst) throw new Error(route + ": Tab escaped the navigation drawer focus trap");
    await page.keyboard.press("Escape");
    const closed = await page.evaluate(() => ({
      expanded: document.querySelector("#menuToggle")?.getAttribute("aria-expanded") === "true",
      ariaHidden: document.querySelector("#siteNavDrawer")?.getAttribute("aria-hidden"),
      scrimHidden: document.querySelector("#siteNavScrim")?.hidden === true,
      focusRestored: document.activeElement?.id === "menuToggle",
      bodyUnlocked: !document.body.classList.contains("site-menu-open")
    }));
    if (closed.expanded || closed.ariaHidden !== "true" || !closed.scrimHidden ||
        !closed.focusRestored || !closed.bodyUnlocked) {
      throw new Error(route + ": navigation drawer did not close and restore focus cleanly: " +
        JSON.stringify(closed));
    }

    // The trigger itself must also close the drawer after lazy loading has completed.
    await menuButton.click();
    await page.waitForFunction(() =>
      document.querySelector("#siteNavDrawer")?.classList.contains("is-open") === true
    , null, { timeout: 5000 });
    await menuButton.click();
    await page.waitForFunction(() =>
      document.querySelector("#siteNavDrawer")?.classList.contains("is-open") === false
    , null, { timeout: 5000 });
    const toggleClosed = await page.evaluate(() => ({
      expanded: document.querySelector("#menuToggle")?.getAttribute("aria-expanded"),
      focusRestored: document.activeElement?.id === "menuToggle",
      bodyUnlocked: !document.body.classList.contains("site-menu-open")
    }));
    if (toggleClosed.expanded !== "false" || !toggleClosed.focusRestored || !toggleClosed.bodyUnlocked) {
      throw new Error(route + ": menu trigger did not toggle the drawer closed: " +
        JSON.stringify(toggleClosed));
    }
  }

  // Verify the on-demand theme chooser is complete, viewport-contained and persistent.
  if (route === "index.html") {
    const originalTheme = await page.evaluate(() => ({
      palette: localStorage.getItem("mrsiavash-palette"),
      mode: localStorage.getItem("mrsiavash-theme")
    }));
    const themeLoader = page.locator("#visualThemeLoad");
    if (await themeLoader.count() !== 1) {
      throw new Error("homepage is missing the visual theme chooser trigger");
    }
    await themeLoader.click();
    await page.waitForFunction(() =>
      document.querySelector("#visualThemePicker")?.open === true
    , null, { timeout: 8000 });
    const themeChoices = await page.evaluate(() => {
      const picker = document.querySelector("#visualThemePicker");
      const menu = picker?.querySelector(".visual-theme-menu");
      const rect = menu?.getBoundingClientRect();
      return {
        options: [...(picker?.querySelectorAll("[data-theme-choice]") || [])].map(item => item.dataset.themeChoice),
        menuBounds: rect ? { left: Math.round(rect.left), right: Math.round(rect.right) } : null,
        viewport: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth
      };
    });
    if (JSON.stringify(themeChoices.options) !== JSON.stringify(["classic","boy","girl"]) ||
        !themeChoices.menuBounds || themeChoices.menuBounds.left < -1 ||
        themeChoices.menuBounds.right > themeChoices.viewport + 1 ||
        themeChoices.documentWidth > themeChoices.viewport + 1) {
      throw new Error("visual theme chooser is clipped or incomplete: " + JSON.stringify(themeChoices));
    }
    await page.locator('[data-theme-choice="boy"]').click();
    const selectedBoy = await page.evaluate(() => ({
      palette: document.documentElement.dataset.palette,
      saved: localStorage.getItem("mrsiavash-palette")
    }));
    if (selectedBoy.palette !== "boy" || selectedBoy.saved !== "boy") {
      throw new Error("boy palette did not persist: " + JSON.stringify(selectedBoy));
    }
    await page.locator("#themeToggle").click();
    const independentMode = await page.evaluate(() => ({
      palette: document.documentElement.dataset.palette,
      mode: document.documentElement.dataset.theme,
      savedMode: localStorage.getItem("mrsiavash-theme")
    }));
    if (independentMode.palette !== "boy" || !["light","dark"].includes(independentMode.mode) ||
        independentMode.savedMode !== independentMode.mode) {
      throw new Error("light/dark toggle changed or failed to preserve the selected palette: " +
        JSON.stringify(independentMode));
    }
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.dataset.palette === "boy", null, { timeout: 8000 });
    const persisted = await page.evaluate(() => ({
      palette: document.documentElement.dataset.palette,
      saved: localStorage.getItem("mrsiavash-palette")
    }));
    if (persisted.palette !== "boy" || persisted.saved !== "boy") {
      throw new Error("visual theme was not restored after reload: " + JSON.stringify(persisted));
    }
    await page.evaluate(original => {
      if (original.palette === null) localStorage.removeItem("mrsiavash-palette");
      else localStorage.setItem("mrsiavash-palette", original.palette);
      if (original.mode === null) localStorage.removeItem("mrsiavash-theme");
      else localStorage.setItem("mrsiavash-theme", original.mode);
    }, originalTheme);
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() =>
      document.documentElement.dataset.palette === (originalTheme.palette || "classic") &&
      document.documentElement.dataset.theme === (originalTheme.mode || "dark")
    , null, { timeout: 8000 });
    await page.locator("#visualThemeLoad").click();
    await page.waitForFunction(() => document.querySelector("#visualThemePicker")?.open === true, null, { timeout: 8000 });
    await page.locator("#visualThemePicker > summary").click();
  }

  // Serve axe from the same origin so the site's strict script-src 'self' policy remains enforced.
  await page.addScriptTag({ url: "http://127.0.0.1:4174/__axe.min.js" });
  let axeAudit;
  axeAuditRunning = true;
  try {
    axeAudit = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] }
    });
    return result.violations.map(violation => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.slice(0, 4).map(node => ({
        target: node.target,
        summary: (node.failureSummary || "").slice(0, 260)
      }))
    }));
    });
  } finally {
    axeAuditRunning = false;
  }

  const structural = await page.evaluate(() => {
    const visible = element => {
      const style = getComputedStyle(element);
      return !element.hidden && style.display !== "none" && style.visibility !== "hidden" &&
        element.getClientRects().length > 0;
    };
    const textOf = element => String(
      element.getAttribute("aria-label") ||
      element.getAttribute("title") ||
      element.getAttribute("aria-labelledby")?.split(/\\s+/)
        .map(id => document.getElementById(id)?.textContent || "").join(" ") ||
      element.innerText ||
      element.textContent ||
      ""
    ).replace(/\\s+/g, " ").trim();
    const duplicateIds = [...document.querySelectorAll("[id]")].map(element => element.id)
      .filter((id, index, all) => all.indexOf(id) !== index);
    const controls = [...document.querySelectorAll("input:not([type=hidden]), select, textarea")]
      .filter(visible)
      .filter(element => {
        const hasExplicitLabel = Boolean(element.getAttribute("aria-label") ||
          element.getAttribute("aria-labelledby"));
        const hasForLabel = element.id && [...document.querySelectorAll("label[for]")]
          .some(label => label.htmlFor === element.id && visible(label));
        return !hasExplicitLabel && !hasForLabel && !element.closest("label");
      });
    const unnamedButtons = [...document.querySelectorAll("button")]
      .filter(visible).filter(element => !textOf(element));
    const unnamedLinks = [...document.querySelectorAll("a[href]")]
      .filter(visible).filter(element => {
        const imageName = [...element.querySelectorAll("img[alt]")]
          .map(image => image.getAttribute("alt")).join(" ").trim();
        return !textOf(element) && !imageName;
      });
    const imagesWithoutAlt = [...document.querySelectorAll("img")]
      .filter(element => !element.hasAttribute("alt"));
    const framesWithoutTitle = [...document.querySelectorAll("iframe")]
      .filter(element => !element.getAttribute("title")?.trim());
    const unsafeBlankLinks = [...document.querySelectorAll('a[target="_blank"]')]
      .filter(element => !element.relList.contains("noopener"));
    const mainLandmarks = [...document.querySelectorAll("main,[role=main]")].filter(visible);
    const visibleH1 = [...document.querySelectorAll("h1")].filter(visible);
    return {
      title: document.title.trim(),
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      mainCount: mainLandmarks.length,
      h1Count: visibleH1.length,
      duplicateIds,
      unlabeledControls: controls.map(element => element.outerHTML.slice(0, 180)),
      unnamedButtons: unnamedButtons.map(element => element.outerHTML.slice(0, 180)),
      unnamedLinks: unnamedLinks.map(element => element.outerHTML.slice(0, 180)),
      imagesWithoutAlt: imagesWithoutAlt.map(element => element.outerHTML.slice(0, 180)),
      framesWithoutTitle: framesWithoutTitle.map(element => element.outerHTML.slice(0, 180)),
      unsafeBlankLinks: unsafeBlankLinks.map(element => element.outerHTML.slice(0, 180)),
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      contentOverflowElements: [...document.querySelectorAll("body *")].filter(element => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const decorative = element.closest('[aria-hidden="true"]') ||
          (style.position === "fixed" && style.pointerEvents === "none");
        return !decorative && rect.width > 0 &&
          (rect.left < -2 || rect.right > window.innerWidth + 2);
      }).slice(0, 8).map(element => element.outerHTML.slice(0, 140))
    };
  });

  const findings = [];
  if (!structural.title) findings.push("missing document title");
  if (!structural.lang || !structural.dir) findings.push("missing document language or direction");
  if (structural.mainCount !== 1) findings.push("expected exactly one visible main landmark, got " + structural.mainCount);
  if (structural.h1Count !== 1) findings.push("expected exactly one visible h1, got " + structural.h1Count);
  for (const key of ["duplicateIds", "unlabeledControls", "unnamedButtons", "unnamedLinks",
    "imagesWithoutAlt", "framesWithoutTitle", "unsafeBlankLinks"]) {
    if (structural[key].length) findings.push(key + ": " + JSON.stringify(structural[key]));
  }
  if (structural.contentOverflowElements.length) {
    findings.push("mobile content overflow at " + structural.viewportWidth + "px: " +
      JSON.stringify(structural.contentOverflowElements));
  }
  if (structural.documentWidth > structural.viewportWidth) {
    findings.push("mobile document overflow: scrollWidth " + structural.documentWidth +
      " > innerWidth " + structural.viewportWidth);
  }

  const responsiveMeasurements = [];
  const RESPONSIVE_VIEWPORTS = [
    { width: 320, height: 640, label: "small mobile" },
    { width: 360, height: 800, label: "mobile" },
    { width: 390, height: 844, label: "mobile reference" },
    { width: 768, height: 1024, label: "tablet portrait" },
    { width: 844, height: 390, label: "mobile landscape" },
    { width: 1024, height: 768, label: "tablet landscape" },
    { width: 1440, height: 900, label: "desktop" }
  ];
  for (const viewport of RESPONSIVE_VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    ));
    const measurement = await page.evaluate(() => {
      const contentOverflowElements = [...document.querySelectorAll("body *")]
        .map(element => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const decorative = element.closest('[aria-hidden="true"]') ||
            (style.position === "fixed" && style.pointerEvents === "none");
          return {
            tag: element.tagName.toLowerCase(),
            id: element.id || "",
            className: typeof element.className === "string" ? element.className.slice(0, 90) : "",
            left: Math.round(rect.left),
            right: Math.round(rect.right),
            width: Math.round(rect.width),
            decorative: Boolean(decorative),
            visible: element.getClientRects().length > 0,
            html: element.outerHTML.slice(0, 140)
          };
        })
        .filter(item => item.visible && !item.decorative && item.width > 0 &&
          (item.left < -2 || item.right > window.innerWidth + 2))
        .sort((a, b) => b.right - a.right)
        .slice(0, 8);
      const metrics = element => {
        if (!element) return null;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          id: element.id || "",
          className: typeof element.className === "string" ? element.className : "",
          rect: { left: rect.left, right: rect.right, width: rect.width },
          clientWidth: element.clientWidth,
          scrollWidth: element.scrollWidth,
          offsetWidth: element.offsetWidth,
          boxSizing: style.boxSizing,
          width: style.width,
          minWidth: style.minWidth,
          paddingInline: style.paddingInline,
          marginInline: style.marginInline,
          overflowX: style.overflowX,
          boxShadow: style.boxShadow,
          position: style.position
        };
      };
      const internalOverflowElements = [...document.querySelectorAll(".studio-shell *")]
        .map(element => {
          const style = getComputedStyle(element);
          return {
            tag: element.tagName.toLowerCase(),
            id: element.id || "",
            className: typeof element.className === "string" ? element.className.slice(0, 100) : "",
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
            rect: (() => { const rect = element.getBoundingClientRect(); return { left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) }; })(),
            minWidth: style.minWidth,
            whiteSpace: style.whiteSpace,
            text: (element.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 90)
          };
        })
        .filter(item => item.scrollWidth > item.clientWidth + 2)
        .sort((a, b) => (b.scrollWidth - b.clientWidth) - (a.scrollWidth - a.clientWidth))
        .slice(0, 12);
      return {
        viewport: window.innerWidth,
        height: window.innerHeight,
        document: document.documentElement.scrollWidth,
        header: (() => {
          const brand = document.querySelector(".brand");
          const actions = document.querySelector(".header-actions");
          const nav = document.querySelector(".main-nav");
          const toggle = document.querySelector("#menuToggle");
          const rect = element => {
            if (!element) return null;
            const box = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return { left: Math.round(box.left), right: Math.round(box.right), top: Math.round(box.top), bottom: Math.round(box.bottom), visible: style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0 };
          };
          return {
            ready: document.documentElement.classList.contains("site-navigation-ready"),
            loading: document.documentElement.classList.contains("site-navigation-loading"),
            brand: rect(brand), actions: rect(actions), nav: rect(nav), toggle: rect(toggle),
            headerScrollWidth: document.querySelector(".header-inner")?.scrollWidth || 0,
            headerClientWidth: document.querySelector(".header-inner")?.clientWidth || 0
          };
        })(),
        internalOverflowElements,
        rootMetrics: {
          html: metrics(document.documentElement),
          body: metrics(document.body),
          shell: metrics(document.querySelector(".studio-shell")),
          main: metrics(document.querySelector("#studio-main")),
          hero: metrics(document.querySelector(".studio-hero")),
          heroArt: metrics(document.querySelector(".studio-hero-art")),
          topbar: metrics(document.querySelector(".studio-topbar")),
          directChildren: [...document.body.children].map(element => metrics(element)),
          heroArtPseudo: (() => {
            const heroArt = document.querySelector(".studio-hero-art");
            if (!heroArt) return [];
            return ["::before","::after"].map(pseudo => {
              const style = getComputedStyle(heroArt, pseudo);
              return { pseudo, content: style.content, position: style.position, width: style.width, left: style.left, right: style.right, boxShadow: style.boxShadow, transform: style.transform };
            });
          })()
        },
        contentOverflowElements
      };
    });
    responsiveMeasurements.push({ ...measurement, label: viewport.label });
    if (measurement.document > measurement.viewport || measurement.contentOverflowElements.length) {
      findings.push("responsive overflow at " + viewport.width + "x" + viewport.height +
        " (" + viewport.label + "): " + JSON.stringify(measurement));
    }
    if (measurement.header?.ready) {
      if (viewport.width <= 1060) {
        if (measurement.header.nav?.visible) {
          findings.push("mobile/tablet primary links should be collapsed into the grouped drawer at " + viewport.width + "px");
        }
        if (!measurement.header.toggle?.visible) {
          findings.push("mobile/tablet navigation trigger is not visible at " + viewport.width + "px");
        }
        if (measurement.header.brand && measurement.header.actions &&
            Math.abs(measurement.header.brand.top - measurement.header.actions.top) > 4) {
          findings.push("mobile header brand and controls wrapped onto separate rows at " + viewport.width + "px: " +
            JSON.stringify(measurement.header));
        }
      } else {
        if (!measurement.header.nav?.visible || measurement.header.toggle?.visible) {
          findings.push("desktop navigation layout is not in its expanded state at " + viewport.width + "px: " +
            JSON.stringify(measurement.header));
        }
      }
    }
    if (route === "index.html" && await page.locator("#visualThemePicker").count()) {
      const summary = page.locator("#visualThemePicker > summary");
      await summary.click();
      const bounds = await page.locator(".visual-theme-menu").evaluate(menu => {
        const rect = menu.getBoundingClientRect();
        return {
          left: Math.round(rect.left), right: Math.round(rect.right),
          viewport: window.innerWidth, documentWidth: document.documentElement.scrollWidth
        };
      });
      if (bounds.left < -1 || bounds.right > bounds.viewport + 1 ||
          bounds.documentWidth > bounds.viewport + 1) {
        findings.push("visual theme menu leaves the viewport at " + viewport.width + "px: " + JSON.stringify(bounds));
      }
      await summary.click();
    }
  }
  const mobileWidth = responsiveMeasurements.find(item => item.viewport === 390);
  const desktopWidth = responsiveMeasurements.find(item => item.viewport === 1440);

  // Confirm the actual worker activation and Cache Storage contents, not only
  // the version string in the source file. This runs in an isolated local origin.
  await page.waitForFunction(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const registration = await navigator.serviceWorker.getRegistration();
    return Boolean(registration?.active);
  }, null, { timeout: 12000 }).catch(() => {});

  const serviceWorkerState = await page.evaluate(async () => {
    const response = await fetch("./sw.js", { cache: "no-store" });
    const source = response.ok ? await response.text() : "";
    const declaredCacheVersion = source.match(/CACHE_NAME[^"]*"([^"]+)"/)?.[1] || null;
    const registration = "serviceWorker" in navigator
      ? await navigator.serviceWorker.getRegistration()
      : null;
    const cacheNames = await caches.keys();
    const expectedCacheName = declaredCacheVersion
      ? "mr-siavash-ai-shell-" + declaredCacheVersion
      : null;
    const cacheName = cacheNames.find(name => name === expectedCacheName) || null;
    const cache = cacheName ? await caches.open(cacheName) : null;
    const cached = async path => cache
      ? Boolean(await cache.match(new URL("./" + path, new URL(".", location.href)).href))
      : false;
    return {
      declaredCacheVersion,
      registered: Boolean(registration),
      active: Boolean(registration?.active),
      activeScript: registration?.active?.scriptURL || null,
      cacheName,
      privacyHtmlCached: await cached("privacy.html"),
      privacyCssCached: await cached("assets/css/privacy.css"),
      contentHtmlCached: await cached("content.html"),
      contentCssCached: await cached("assets/css/content.css"),
      contentJsCached: await cached("assets/js/content.js"),
      projectCatalogCached: await cached("project-catalog.json"),
      navigationJsCached: await cached("assets/js/site-navigation.js"),
      navigationCssCached: await cached("assets/css/site-navigation.css"),
      catalogJsCached: await cached("assets/js/project-catalog.js"),
      catalogCssCached: await cached("assets/css/project-catalog.css"),
      sharedCssCached: await cached("assets/css/style.css"),
      publicDesignCssCached: await cached("assets/css/public-design-system.css"),
      visualThemeCssCached: await cached("assets/css/visual-themes.css"),
      visualThemeJsCached: await cached("assets/js/visual-themes.js"),
      siteVisualCssCached: await cached("assets/css/site-visual-system.css"),
      compactVisualCssCached: await cached("assets/css/site-visual-compact.css"),
      workspaceVisualCssCached: await cached("assets/css/workspace-visual-system.css"),
      aiWorkspaceHtmlCached: await cached("ai-workspace.html"),
      aiWorkspaceCssCached: await cached("assets/css/ai-workspace.css"),
      aiWorkspaceJsCached: await cached("assets/js/ai-workspace.js"),
      providerVaultCoreCached: await cached("assets/js/provider-vault-core.mjs"),
      workspaceStudioCoreCached: await cached("assets/js/workspace-studio-core.mjs"),
      workspaceStudioJsCached: await cached("assets/js/workspace-studio.js")
    };
  });
  if (serviceWorkerState.declaredCacheVersion !== "v92") {
    findings.push("unexpected declared service-worker cache version: " +
      String(serviceWorkerState.declaredCacheVersion));
  }
  if (!serviceWorkerState.registered || !serviceWorkerState.active) {
    findings.push("service worker did not reach the active state: " +
      JSON.stringify(serviceWorkerState));
  }
  if (serviceWorkerState.cacheName !== "mr-siavash-ai-shell-v92") {
    findings.push("expected active Cache Storage entry mr-siavash-ai-shell-v92: " +
      JSON.stringify(serviceWorkerState));
  }
  if (!serviceWorkerState.privacyHtmlCached ||
      !serviceWorkerState.privacyCssCached ||
      !serviceWorkerState.contentHtmlCached ||
      !serviceWorkerState.contentCssCached ||
      !serviceWorkerState.contentJsCached ||
      !serviceWorkerState.projectCatalogCached ||
      !serviceWorkerState.navigationJsCached ||
      !serviceWorkerState.navigationCssCached ||
      !serviceWorkerState.catalogJsCached ||
      !serviceWorkerState.catalogCssCached ||
      !serviceWorkerState.sharedCssCached ||
      !serviceWorkerState.publicDesignCssCached ||
      !serviceWorkerState.visualThemeCssCached ||
      !serviceWorkerState.visualThemeJsCached ||
      !serviceWorkerState.siteVisualCssCached ||
      !serviceWorkerState.compactVisualCssCached ||
      !serviceWorkerState.workspaceVisualCssCached ||
      !serviceWorkerState.workspaceStudioCoreCached ||
      !serviceWorkerState.workspaceStudioJsCached) {
    findings.push("service worker shell is missing a required public page asset: " +
      JSON.stringify(serviceWorkerState));
  }

  const sharedStylesheet = stylesheetResponses.find(item =>
    item.url.endsWith("/assets/css/style.css")
  );
  const publicDesignStylesheet = stylesheetResponses.find(item =>
    item.url.endsWith("/assets/css/public-design-system.css")
  );
  const workspaceVisualStylesheet = stylesheetResponses.find(item =>
    item.url.endsWith("/assets/css/workspace-visual-system.css")
  );
  const publicDesignRoutes = ["index.html", "agent.html", "identity.html", "learn.html", "projects.html", "research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html", "knowledge.html", "contact.html", "404.html", "privacy.html", "tools.html", "json-workbench.html", "content.html"];
  const workspaceVisualRoutes = ["studio.html", "academy.html", "python.html", "legacy-app.html", "academy-content-studio.html", "subtitle-studio.html"];
  if (publicDesignRoutes.includes(route) &&
      (!publicDesignStylesheet || publicDesignStylesheet.status !== 200)) {
    findings.push("assets/css/public-design-system.css did not load with HTTP 200: " +
      JSON.stringify(publicDesignStylesheet || null));
  }
  if (workspaceVisualRoutes.includes(route) &&
      (!workspaceVisualStylesheet || workspaceVisualStylesheet.status !== 200)) {
    findings.push("assets/css/workspace-visual-system.css did not load with HTTP 200: " +
      JSON.stringify(workspaceVisualStylesheet || null));
  }
  if (["identity.html", "learn.html", "projects.html", "research.html", "ai-engineering.html", "software-engineering.html", "cybersecurity.html", "lab.html", "knowledge.html", "contact.html", "privacy.html", "tools.html", "json-workbench.html", "content.html"].includes(route) &&
      (!sharedStylesheet || sharedStylesheet.status !== 200)) {
    findings.push("shared assets/css/style.css did not load with HTTP 200: " +
      JSON.stringify(sharedStylesheet || null));
  }
  if (route === "privacy.html") {
    const privacyStylesheet = stylesheetResponses.find(item =>
      item.url.endsWith("/assets/css/privacy.css")
    );
    if (!privacyStylesheet || privacyStylesheet.status !== 200) {
      findings.push("privacy.css did not load with HTTP 200: " +
        JSON.stringify(privacyStylesheet || null));
    }
  }
  if (route === "json-workbench.html") {
    const workbenchStylesheet = stylesheetResponses.find(item =>
      item.url.endsWith("/assets/css/json-workbench.css")
    );
    if (!workbenchStylesheet || workbenchStylesheet.status !== 200) {
      findings.push("json-workbench.css did not load with HTTP 200: " +
        JSON.stringify(workbenchStylesheet || null));
    }
  }
  for (const item of failedResponses) {
    if (item.url.startsWith("http://127.0.0.1:4174/")) {
      findings.push("HTTP error response: " + JSON.stringify(item));
    }
  }
  for (const item of failedRequests) {
    if (item.url.startsWith("http://127.0.0.1:4174/")) {
      findings.push("same-origin failed request: " + JSON.stringify(item));
    }
  }
  for (const message of consoleErrors) {
    findings.push("console error: " + message);
  }

  const severeAxeViolations = axeAudit.filter(violation =>
    violation.impact === "critical" || violation.impact === "serious"
  );
  const axeWarnings = axeAudit.filter(violation =>
    violation.impact !== "critical" && violation.impact !== "serious"
  );
  if (severeAxeViolations.length) {
    findings.push("axe WCAG critical/serious violations: " + JSON.stringify(severeAxeViolations));
  }
  if (pageErrors.length) findings.push("uncaught page errors: " + pageErrors.join(" | "));
  page.off("pageerror", onPageError);
  page.off("console", onConsole);
  page.off("requestfailed", onRequestFailed);
  page.off("response", onResponse);

  return {
    route,
    findings,
    title: structural.title,
    axeWarnings,
    mobile: { viewport: mobileWidth.viewport, document: mobileWidth.document },
    desktop: { viewport: desktopWidth.viewport, document: desktopWidth.document },
    responsiveMeasurements,
    serviceWorkerState,
    stylesheetResponses,
    consoleErrors,
    failedRequests,
    failedResponses,
    pageErrors
  };
}

async function main() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(4174, "127.0.0.1", resolve);
  });

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      serviceWorkers: "allow"
    });
    page.setDefaultTimeout(10000);
    // Use a deterministic, read-only content fixture so the accessibility
    // audit does not depend on a live Gateway deployment or real editorial data.
    await page.route("https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/v1/content**", async route => {
      const url = new URL(route.request().url());
      const requestId = "123e4567-e89b-42d3-a456-426614174000";
      const item = {
        id: requestId,
        slug: "accessibility-sample",
        type: "article",
        status: "published",
        title: "نمونه محتوای منتشرشده",
        summary: "نمونه‌ای برای بررسی رابط کتابخانه محتوا.",
        body: "متن ساده و قابل دسترس.\nاین مقدار باید بدون اجرای HTML نمایش داده شود.",
        tags: ["نمونه", "دسترس‌پذیری"],
        references: ["https://docs.example.test/content"],
        version: 1,
        created_at: "2026-11-23T12:00:00.000Z",
        updated_at: "2026-11-23T12:00:00.000Z",
        published_at: "2026-11-23T12:00:00.000Z"
      };
      const payload = url.pathname.endsWith("/v1/content")
        ? { items: [{ ...item, body: undefined }], count: 1, has_more: false, next_cursor: null, request_id: requestId }
        : { item, request_id: requestId };
      await route.fulfill({
        status: 200,
        contentType: "application/json; charset=utf-8",
        headers: {
          "Access-Control-Allow-Origin": "http://127.0.0.1:4174",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Vary": "Origin"
        },
        body: JSON.stringify(payload)
      });
    });

    const results = [];
    for (const route of ROUTES) results.push(await auditPage(page, route));

    const failures = results.filter(result => result.findings.length);
    if (failures.length) {
      for (const result of failures) {
        process.stderr.write("\\n" + result.route + ":\\n - " + result.findings.join("\\n - ") + "\\n");
      }
      throw new Error(failures.length + " route(s) failed accessibility/responsive smoke checks");
    }

    process.stdout.write("Site accessibility and WCAG axe smoke: PASS\\n");
    for (const result of results) {
      process.stdout.write(" - " + result.route + ": " + result.title +
        (result.axeWarnings.length ? " (" + result.axeWarnings.length + " moderate/minor axe warning(s))" : "") + "\\n");
      process.stdout.write("   Mobile 390x844: scrollWidth=" + result.mobile.document +
        ", innerWidth=" + result.mobile.viewport + "\\n");
      process.stdout.write("   Desktop 1440x900: scrollWidth=" + result.desktop.document +
        ", innerWidth=" + result.desktop.viewport + "\\n");
      process.stdout.write("   Responsive matrix: " + result.responsiveMeasurements.map(item => item.label + " " + item.viewport + "x" + item.height + " (scrollWidth " + item.document + ")").join(" | ") + "\\n");
      process.stdout.write("   Service Worker runtime: " + JSON.stringify(result.serviceWorkerState) + "\\n");
      if (result.stylesheetResponses.length) {
        process.stdout.write("   Stylesheets: " + JSON.stringify(result.stylesheetResponses) + "\\n");
      }
      if (result.consoleErrors.length || result.failedRequests.length ||
          result.failedResponses.length || result.pageErrors.length) {
        process.stdout.write("   Runtime diagnostics: " + JSON.stringify({
          consoleErrors: result.consoleErrors,
          failedRequests: result.failedRequests,
          failedResponses: result.failedResponses,
          pageErrors: result.pageErrors
        }) + "\\n");
      }
      if (result.axeWarnings.length) {
        process.stdout.write("   Axe non-blocking warnings: " + JSON.stringify(result.axeWarnings.map(item => ({
          id: item.id, impact: item.impact, help: item.help, nodes: item.nodes
        }))) + "\\n");
      }
    }
    process.stdout.write("Checks: WCAG 2.1 A/AA, 320/360/390px mobile, 768/1024px tablet, landscape and 1440px desktop responsive overflow matrix, unified public-design and workspace CSS HTTP 200, active Service Worker v84, AI provider-vault module and Cache Storage privacy assets, navigation/content landmarks, console errors, failed same-origin requests, HTTP failures, and uncaught page errors.\\n");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
});
