(() => {
  "use strict";
  const status = document.getElementById("loadStatus");
  const appParts = [
    "./assets/academy-app.js.gz.b64",
    "./assets/academy-app-tail-19.b64",
    "./assets/academy-app-tail-20.b64",
    "./assets/academy-app-tail-21-23.b64",
  ];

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

  async function readBase64Text(path) {
    const response = await fetch(path, { cache: "no-cache", credentials: "same-origin" });
    if (!response.ok) throw new Error("دریافت فایل ناموفق بود (" + response.status + ")");
    const encoded = (await response.text()).replace(/\s/g, "");
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
      throw new Error("قالب فایل فشرده معتبر نیست: " + path);
    }
    return encoded;
  }

  async function decompressBase64(encoded) {
    const binary = atob(encoded);
    const compressed = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      compressed[index] = binary.charCodeAt(index);
    }
    if (typeof DecompressionStream !== "function") {
      throw new Error("مرورگر از بازکردن فایل فشرده پشتیبانی نمی‌کند");
    }
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function start() {
    try {
      const [styleEncoded, appChunks] = await Promise.all([
        readBase64Text("./assets/academy-styles.css.gz.b64"),
        Promise.all(appParts.map(readBase64Text)),
      ]);
      const appEncoded = appChunks.join("");
      if (appEncoded.length !== 177044) {
        throw new Error("باندل برنامه کامل دریافت نشد (" + appEncoded.length + "/177044)");
      }
      // The legacy sixth prefix segment has one known transcription error.
      // Correct that single verified character before decoding the source bundle.
      const repairIndex = 71604;
      if (appEncoded[repairIndex] !== "P") {
        throw new Error("نسخهٔ پیشوند باندل با منبع تأییدشده هم‌خوان نیست");
      }
      const verifiedAppEncoded =
        appEncoded.slice(0, repairIndex) + "J" + appEncoded.slice(repairIndex + 1);
      const [styleBytes, scriptBytes] = await Promise.all([
        decompressBase64(styleEncoded),
        decompressBase64(verifiedAppEncoded),
      ]);
      const css = new TextDecoder("utf-8", { fatal: true }).decode(styleBytes);
      const style = document.createElement("style");
      style.dataset.aiAcademy = "true";
      style.textContent = css;
      document.head.append(style);
      const moduleUrl = URL.createObjectURL(new Blob([scriptBytes], { type: "text/javascript" }));
      try {
        await import(moduleUrl);
      } finally {
        URL.revokeObjectURL(moduleUrl);
      }
      if (status) status.remove();
    } catch (error) {
      showFailure(error instanceof Error ? error.message : "خطای ناشناخته");
    }
  }

  start();
})();