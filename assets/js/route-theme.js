(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  if (!root || !body) return;

  const STORAGE_KEY = "mrsiavash-theme";
  const PALETTE_KEY = "mrsiavash-palette";
  const meta = document.querySelector('meta[name="theme-color"]');

  const readPalette = () => {
    try {
      const value = window.localStorage.getItem(PALETTE_KEY);
      return value === "boy" || value === "girl" ? value : "classic";
    } catch {
      return "classic";
    }
  };

  root.dataset.palette = readPalette();
  if (root.dataset.palette !== "classic" &&
      !document.querySelector('link[data-visual-themes-css]')) {
    const paletteStyles = document.createElement("link");
    paletteStyles.rel = "stylesheet";
    paletteStyles.href = "./assets/css/visual-themes.css";
    paletteStyles.dataset.visualThemesCss = "1";
    document.head.append(paletteStyles);
  }

  const readMode = () => {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === "light" || value === "dark" ? value : "dark";
    } catch {
      return "dark";
    }
  };

  const writeMode = mode => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
      return true;
    } catch {
      return false;
    }
  };

  const findHost = () => {
    const family = body.dataset.routeFamily || "";
    if (family === "studio") {
      return { host: document.querySelector(".studio-topbar"), before: document.querySelector(".studio-back") };
    }
    if (family === "subtitle-studio") {
      return { host: document.querySelector(".topline"), before: document.querySelector(".back-link") };
    }
    if (family === "academy" || family === "legacy-app") {
      return { host: document.querySelector(".topbar-actions"), before: null };
    }
    if (family === "academy-content-studio") {
      const host = document.querySelector(".topbar");
      return { host, before: host?.querySelector(".button-quiet") || null };
    }
    if (family === "admin-support") {
      const host = document.querySelector(".admin-support-intro");
      return { host, before: host?.querySelector("a.button") || null };
    }
    return {
      host: document.querySelector(".topbar-actions, .header-actions, header"),
      before: null
    };
  };

  const mountButton = () => {
    const existing = document.querySelector("#themeToggle, .route-theme-toggle");
    if (existing) return existing;

    const { host, before } = findHost();
    if (!host) return null;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "route-theme-toggle";
    button.setAttribute("aria-label", "فعال‌کردن تم روشن");

    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.dataset.routeThemeIcon = "true";
    icon.textContent = "☼";
    button.append(icon);

    if (before && before.parentElement === host) host.insertBefore(button, before);
    else host.append(button);

    return button;
  };

  const button = mountButton();
  let mode = readMode();

  const apply = nextMode => {
    mode = nextMode === "light" ? "light" : "dark";
    root.dataset.theme = mode;

    if (meta) {
      const paletteColors = {
        classic: { dark: "#08171d", light: "#eef7f6" },
        boy: { dark: "#0d1724", light: "#edf5f9" },
        girl: { dark: "#1a1422", light: "#fff2f8" }
      };
      meta.content = paletteColors[root.dataset.palette || "classic"][mode];
    }
    if (button) {
      button.setAttribute("aria-pressed", String(mode === "light"));
      button.setAttribute(
        "aria-label",
        mode === "light" ? "فعال‌کردن تم تاریک" : "فعال‌کردن تم روشن"
      );
      const icon = button.querySelector("[data-route-theme-icon]");
      if (icon) icon.textContent = mode === "light" ? "☾" : "☼";
    }
  };

  apply(mode);

  button?.addEventListener("click", () => {
    const nextMode = mode === "dark" ? "light" : "dark";
    apply(nextMode);
    writeMode(nextMode);
  });
})();
