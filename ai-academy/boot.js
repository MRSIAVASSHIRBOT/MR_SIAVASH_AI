(() => {
  "use strict";
  const status = document.getElementById("loadStatus");
  function showFailure(message) {
    if (!status) return;
    status.hidden = false;
    status.textContent = "بارگذاری مدرسهٔ هوش مصنوعی کامل نشد. اتصال اینترنت را بررسی و دوباره تلاش کن. جزئیات: " + message;
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "تلاش دوباره";
    retry.addEventListener("click", () => window.location.reload());
    status.append(document.createElement("br"), retry);
  }
  async function readCompressedText(path) {
    const response = await fetch(path, { cache: "no-cache", credentials: "same-origin" });
    if (!response.ok) throw new Error("دریافت فایل ناموفق بود (" + response.status + ")");
    const encoded = (await response.text()).trim();
    if (!encoded || !/^[A-Za-z0-9+/=\s]+$/.test(encoded)) throw new Error("قالب فایل فشرده معتبر نیست");
    const binary = atob(encoded.replace(/\s/g, ""));
    const compressed = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) compressed[index] = binary.charCodeAt(index);
    if (typeof DecompressionStream !== "function") throw new Error("مرورگر از بازکردن فایل فشرده پشتیبانی نمی‌کند");
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function start() {
    try {
      const [styleBytes, scriptBytes] = await Promise.all([
        readCompressedText("./assets/academy-styles.css.gz.b64"),
        readCompressedText("./assets/academy-app.js.gz.b64"),
      ]);
      const css = new TextDecoder("utf-8", { fatal: true }).decode(styleBytes);
      const style = document.createElement("style");
      style.dataset.aiAcademy = "true";
      style.textContent = css;
      document.head.append(style);
      const moduleUrl = URL.createObjectURL(new Blob([scriptBytes], { type: "text/javascript" }));
      try { await import(moduleUrl); }
      finally { URL.revokeObjectURL(moduleUrl); }
      if (status) status.remove();
    } catch (error) {
      showFailure(error instanceof Error ? error.message : "خطای ناشناخته");
    }
  }
  start();
})();