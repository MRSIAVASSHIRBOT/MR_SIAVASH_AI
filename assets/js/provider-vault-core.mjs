const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const VAULT_VERSION = 1;
export const VAULT_ITERATIONS = 310000;
export const MAX_PROFILES = 5;

export const PROVIDERS = Object.freeze({
  gemini: Object.freeze({
    label: "Google Gemini",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/interactions",
    defaultModel: "gemini-3.5-flash-lite",
    authHeader: "x-goog-api-key",
    kind: "gemini"
  }),
  groq: Object.freeze({
    label: "Groq",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    defaultModel: "openai/gpt-oss-20b",
    authHeader: "Authorization",
    kind: "openai-compatible"
  }),
  openrouter: Object.freeze({
    label: "OpenRouter",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "",
    authHeader: "Authorization",
    kind: "openai-compatible"
  })
});

export class ProviderRequestError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ProviderRequestError";
    this.code = code;
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  if (typeof value !== "string" || value.length > 2000000) throw new Error("Vault data is invalid.");
  const binary = atob(value);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function assertPassphrase(passphrase) {
  if (typeof passphrase !== "string" || passphrase.length < 12 || passphrase.length > 256) {
    throw new Error("گذرواژه خزانه باید بین ۱۲ تا ۲۵۶ نویسه باشد.");
  }
}

export function validateProfiles(profiles) {
  if (!Array.isArray(profiles) || profiles.length > MAX_PROFILES) {
    throw new Error("تعداد اتصال‌ها معتبر نیست.");
  }
  const ids = new Set();
  return profiles.map(profile => {
    if (!profile || typeof profile !== "object" || Array.isArray(profile)) throw new Error("ساختار اتصال معتبر نیست.");
    const provider = PROVIDERS[profile.provider];
    if (!provider) throw new Error("ارائه‌دهنده پشتیبانی نمی‌شود.");
    if (typeof profile.id !== "string" || !/^[a-zA-Z0-9-]{8,80}$/.test(profile.id) || ids.has(profile.id)) {
      throw new Error("شناسه اتصال معتبر نیست.");
    }
    ids.add(profile.id);
    if (typeof profile.label !== "string" || !profile.label.trim() || profile.label.length > 48) {
      throw new Error("نام اتصال معتبر نیست.");
    }
    if (typeof profile.model !== "string" || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{1,149}$/.test(profile.model)) {
      throw new Error("شناسه مدل معتبر نیست.");
    }
    if (typeof profile.apiKey !== "string" || profile.apiKey.length < 8 || profile.apiKey.length > 512 || profile.apiKey.trim() !== profile.apiKey) {
      throw new Error("کلید API معتبر نیست.");
    }
    if (profile.addedAt !== undefined && typeof profile.addedAt !== "string") {
      throw new Error("تاریخ اتصال معتبر نیست.");
    }
    return {
      id: profile.id,
      provider: profile.provider,
      label: profile.label.trim(),
      model: profile.model.trim(),
      apiKey: profile.apiKey,
      addedAt: profile.addedAt || new Date().toISOString()
    };
  });
}

async function deriveVaultKey(passphrase, salt, iterations = VAULT_ITERATIONS) {
  assertPassphrase(passphrase);
  if (!(salt instanceof Uint8Array) || salt.byteLength !== 16) throw new Error("نمک رمزنگاری معتبر نیست.");
  if (!Number.isInteger(iterations) || iterations < 200000 || iterations > 1000000) {
    throw new Error("تنظیمات مشتق‌سازی کلید معتبر نیست.");
  }
  const material = await crypto.subtle.importKey("raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function sealProfiles(cryptoKey, profiles, salt, iterations = VAULT_ITERATIONS) {
  const validated = validateProfiles(profiles);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(validated));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cryptoKey, plaintext);
  return Object.freeze({
    version: VAULT_VERSION,
    algorithm: "AES-GCM-256",
    kdf: "PBKDF2-SHA256",
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    updatedAt: new Date().toISOString()
  });
}

export async function createVault(passphrase) {
  assertPassphrase(passphrase);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cryptoKey = await deriveVaultKey(passphrase, salt, VAULT_ITERATIONS);
  const record = await sealProfiles(cryptoKey, [], salt, VAULT_ITERATIONS);
  return Object.freeze({ record, cryptoKey, profiles: [] });
}

export async function unlockVault(passphrase, record) {
  if (!record || record.version !== VAULT_VERSION ||
      record.algorithm !== "AES-GCM-256" || record.kdf !== "PBKDF2-SHA256") {
    throw new Error("نسخه خزانه پشتیبانی نمی‌شود.");
  }
  try {
    const salt = base64ToBytes(record.salt);
    const iv = base64ToBytes(record.iv);
    const ciphertext = base64ToBytes(record.ciphertext);
    if (iv.byteLength !== 12 || ciphertext.byteLength < 16 || ciphertext.byteLength > 100000) {
      throw new Error("Invalid encrypted payload.");
    }
    const cryptoKey = await deriveVaultKey(passphrase, salt, record.iterations);
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, cryptoKey, ciphertext);
    const profiles = validateProfiles(JSON.parse(decoder.decode(plaintext)));
    return Object.freeze({ record, cryptoKey, profiles });
  } catch {
    throw new Error("گذرواژه اشتباه است یا اطلاعات خزانه آسیب دیده‌اند.");
  }
}

export async function updateVault(record, cryptoKey, profiles) {
  if (!record || !cryptoKey) throw new Error("خزانه قفل است.");
  const salt = base64ToBytes(record.salt);
  return sealProfiles(cryptoKey, profiles, salt, record.iterations);
}

function extractProviderText(providerId, payload) {
  if (providerId === "gemini") {
    if (typeof payload?.output_text === "string" && payload.output_text.trim()) return payload.output_text.trim();
    const outputs = Array.isArray(payload?.outputs) ? payload.outputs : [];
    const steps = Array.isArray(payload?.steps) ? payload.steps.filter(step => step?.type === "model_output") : [];
    const textParts = [
      ...outputs.flatMap(output => Array.isArray(output?.content) ? output.content : []),
      ...steps.flatMap(step => Array.isArray(step?.content) ? step.content : [])
    ];
    return textParts
      .filter(part => part && part.type === "text" && typeof part.text === "string")
      .map(part => part.text)
      .join("\n").trim();
  }
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content.filter(part => part && part.type === "text" && typeof part.text === "string")
      .map(part => part.text).join("\n").trim();
  }
  return "";
}

function statusError(status) {
  if (status === 401 || status === 403) return new ProviderRequestError("auth", "کلید یا مجوز اتصال پذیرفته نشد.");
  if (status === 429) return new ProviderRequestError("quota", "سهمیه یا محدودیت درخواست ارائه‌دهنده پر شده است.");
  if (status >= 500) return new ProviderRequestError("provider", "سرویس ارائه‌دهنده موقتاً در دسترس نیست.");
  if (status === 400 || status === 404) return new ProviderRequestError("request", "مدل یا قالب درخواست پذیرفته نشد؛ شناسه مدل را بررسی کن.");
  return new ProviderRequestError("http", "درخواست ارائه‌دهنده با وضعیت HTTP " + status + " ناموفق بود.");
}

export async function callProvider(profile, prompt, options = {}) {
  const validated = validateProfiles([profile])[0];
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000) {
    throw new ProviderRequestError("input", "متن درخواست باید بین ۱ تا ۴۰۰۰ نویسه باشد.");
  }
  const provider = PROVIDERS[validated.provider];
  const fetchImpl = options.fetchImpl || fetch;
  const maxTokens = Number.isInteger(options.maxTokens) ? Math.min(800, Math.max(16, options.maxTokens)) : 500;
  const headers = { "Content-Type": "application/json", "Accept": "application/json" };
  let body;

  if (provider.kind === "gemini") {
    headers["x-goog-api-key"] = validated.apiKey;
    body = { model: validated.model, input: prompt.trim(), store: false };
  } else {
    headers.Authorization = "Bearer " + validated.apiKey;
    body = {
      model: validated.model,
      messages: [{ role: "user", content: prompt.trim() }],
      max_tokens: maxTokens,
      temperature: 0.3,
      stream: false
    };
    if (validated.provider === "openrouter") {
      headers["HTTP-Referer"] = options.siteOrigin || "https://mrsiavasshirbot.github.io";
      headers["X-OpenRouter-Title"] = "MR_SIAVASH_AI";
    }
  }

  const controller = new AbortController();
  const timeoutMs = Number.isInteger(options.timeoutMs) ? Math.min(60000, Math.max(5000, options.timeoutMs)) : 45000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const externalSignal = options.signal;
  const abortFromExternal = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", abortFromExternal, { once: true });
  }
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();

  try {
    const response = await fetchImpl(provider.endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
    let payload = {};
    try { payload = await response.json(); } catch {}
    if (!response.ok) throw statusError(response.status);
    const text = extractProviderText(validated.provider, payload);
    if (!text) throw new ProviderRequestError("empty", "پاسخ متنی معتبری از مدل دریافت نشد.");
    const ended = typeof performance !== "undefined" ? performance.now() : Date.now();
    const usage = payload?.usage && typeof payload.usage === "object" ? {
      inputTokens: Number(payload.usage.total_input_tokens ?? payload.usage.prompt_tokens ?? payload.usage.input_tokens ?? 0) || 0,
      outputTokens: Number(payload.usage.total_output_tokens ?? payload.usage.completion_tokens ?? payload.usage.output_tokens ?? 0) || 0,
      totalTokens: Number(payload.usage.total_tokens ?? 0) || 0
    } : null;
    return Object.freeze({
      text: text.slice(0, 12000),
      latencyMs: Math.max(0, Math.round(ended - started)),
      model: typeof payload?.model === "string" ? payload.model : validated.model,
      usage
    });
  } catch (error) {
    if (error instanceof ProviderRequestError) throw error;
    if (controller.signal.aborted) throw new ProviderRequestError("timeout", "مهلت پاسخ‌گویی مدل به پایان رسید.");
    if (error instanceof TypeError) {
      throw new ProviderRequestError("network", "اتصال مرورگر به ارائه‌دهنده برقرار نشد؛ CORS، اینترنت یا سیاست سرویس را بررسی کن.");
    }
    throw new ProviderRequestError("network", "ارتباط با ارائه‌دهنده ناموفق بود.");
  } finally {
    clearTimeout(timeout);
    if (externalSignal) externalSignal.removeEventListener("abort", abortFromExternal);
  }
}
