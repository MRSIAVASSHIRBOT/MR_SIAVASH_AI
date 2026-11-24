import {
  inspectJsonInput,
  serializeJsonValue,
} from "./json-workbench-core.mjs";

const input = document.querySelector("#jsonInput");
const output = document.querySelector("#jsonOutput");
const status = document.querySelector("#jsonStatus");
const inputBytes = document.querySelector("#jsonInputBytes");
const outputBytes = document.querySelector("#jsonOutputBytes");
const copyButton = document.querySelector('[data-json-action="copy"]');
const actionButtons = [...document.querySelectorAll("[data-json-action]")];

const messages = {
  invalid_input: "ورودی متنی معتبر نیست.",
  input_too_large: "حجم ورودی بیشتر از ۶۴ کیبی‌بایت است.",
  empty_input: "ابتدا یک مقدار JSON وارد کن.",
  invalid_json: "ساختار JSON معتبر نیست؛ نقل‌قول‌ها، ویرگول‌ها و براکت‌ها را بررسی کن.",
  too_deep: "عمق داده از ۶۴ سطح بیشتر است.",
  too_many_nodes: "تعداد مقادیر از ۱۰٬۰۰۰ بیشتر است.",
};

let lastOutput = "";

function formatBytes(bytes) {
  return Number(bytes || 0).toLocaleString("fa-IR") + " بایت";
}

function updateInputBytes() {
  const bytes = new TextEncoder().encode(input.value).byteLength;
  inputBytes.textContent = formatBytes(bytes);
}

function setStatus(message, kind = "neutral") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function clearOutput() {
  lastOutput = "";
  output.textContent = "";
  outputBytes.textContent = formatBytes(0);
  copyButton.disabled = true;
}

function processJson(mode) {
  const result = inspectJsonInput(input.value);
  updateInputBytes();

  if (!result.ok) {
    clearOutput();
    setStatus(messages[result.code] || "JSON قابل پردازش نیست.", "error");
    return;
  }

  if (mode === "validate") {
    clearOutput();
    setStatus(
      "ساختار معتبر است · " +
      result.nodes.toLocaleString("fa-IR") +
      " مقدار · عمق " +
      result.depth.toLocaleString("fa-IR") +
      " سطح.",
      "success",
    );
    return;
  }

  try {
    const serialized = serializeJsonValue(result.value, mode);
    lastOutput = serialized.text;
    output.textContent = serialized.text;
    outputBytes.textContent = formatBytes(serialized.bytes);
    copyButton.disabled = false;
    setStatus(
      (mode === "pretty" ? "JSON با تورفتگی دو فاصله قالب‌بندی شد." : "JSON فشرده شد.") +
      " · " + result.nodes.toLocaleString("fa-IR") + " مقدار.",
      "success",
    );
  } catch {
    clearOutput();
    setStatus("خروجی از محدودهٔ اندازهٔ مجاز فراتر می‌رود.", "error");
  }
}

async function copyOutput() {
  if (!lastOutput) return;
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
    setStatus("کپی امن در این مرورگر در دسترس نیست؛ خروجی را انتخاب و دستی کپی کن.", "error");
    return;
  }
  try {
    await navigator.clipboard.writeText(lastOutput);
    setStatus("خروجی در کلیپ‌بورد کپی شد.", "success");
  } catch {
    setStatus("مرورگر اجازهٔ دسترسی به کلیپ‌بورد را نداد.", "error");
  }
}

function clearAll() {
  input.value = "";
  updateInputBytes();
  clearOutput();
  setStatus("ورودی و خروجی پاک شدند.");
  input.focus();
}

if (input && output && status && inputBytes && outputBytes && copyButton) {
  input.addEventListener("input", updateInputBytes);
  for (const button of actionButtons) {
    button.addEventListener("click", () => {
      const action = button.dataset.jsonAction;
      if (action === "validate") processJson("validate");
      else if (action === "format") processJson("pretty");
      else if (action === "compact") processJson("compact");
      else if (action === "copy") void copyOutput();
      else if (action === "clear") clearAll();
    });
  }
  updateInputBytes();
}
