const DEFAULT_MODEL = "@cf/zai-org/glm-4.7-flash";
const MAX_OUTPUT_TOKENS = 512;
const MAX_MESSAGES = 10;
const DEFAULT_REQUEST_TIMEOUT_MS = 60_000;
const MIN_REQUEST_TIMEOUT_MS = 1_000;
const MAX_REQUEST_TIMEOUT_MS = 60_000;

export class AssistantProviderError extends Error {
  constructor(category, message, { retryable = false } = {}) {
    super(message);
    this.name = "AssistantProviderError";
    this.category = category;
    this.retryable = retryable;
  }
}

function safeModel(value) {
  return typeof value === "string" && /^@cf\/[a-z0-9][a-z0-9._/-]*$/i.test(value)
    ? value
    : DEFAULT_MODEL;
}

function configuredRequestTimeout(env) {
  const configured = Number(env?.AI_REQUEST_TIMEOUT_MS);
  if (!Number.isSafeInteger(configured) || configured <= 0) return DEFAULT_REQUEST_TIMEOUT_MS;
  return Math.min(MAX_REQUEST_TIMEOUT_MS, Math.max(MIN_REQUEST_TIMEOUT_MS, configured));
}

function contentText(value) {
  if (typeof value === "string") return value.trim();
  if (!Array.isArray(value)) return "";
  return value
    .map(part => typeof part === "string" ? part : typeof part?.text === "string" ? part.text : "")
    .filter(Boolean)
    .join("\n")
    .trim();
}

function extractText(result) {
  const candidates = [
    typeof result === "string" ? result : null,
    result?.response,
    result?.output_text,
    result?.result?.response,
    result?.choices?.[0]?.message?.content,
    result?.result?.choices?.[0]?.message?.content,
    result?.message?.content,
    result?.result?.message?.content
  ];
  for (const candidate of candidates) {
    const text = contentText(candidate);
    if (text) return text;
  }
  return "";
}

function normalizeUsage(result) {
  const usage = result?.usage ?? result?.result?.usage;
  if (!usage || typeof usage !== "object") return null;

  const fields = [
    ["inputTokens", usage.prompt_tokens ?? usage.input_tokens],
    ["outputTokens", usage.completion_tokens ?? usage.output_tokens],
    ["totalTokens", usage.total_tokens]
  ];
  const normalized = {};
  for (const [name, value] of fields) {
    if (value !== undefined && value !== null && Number.isFinite(Number(value)) && Number(value) >= 0) {
      normalized[name] = Math.floor(Number(value));
    }
  }
  return Object.keys(normalized).length ? normalized : null;
}

export function classifyAssistantProviderError(error) {
  const message = String(error?.message ?? error ?? "").toLowerCase();

  if (/\b(401|403)\b|unauthori[sz]ed|forbidden|authentication/.test(message)) {
    return new AssistantProviderError("authentication", "The AI provider rejected its configured credentials.");
  }
  if (/\b3040\b|capacity temporarily exceeded/.test(message)) {
    return new AssistantProviderError("capacity", "The AI provider is temporarily at capacity.", { retryable: true });
  }
  if (/\b429\b|rate.?limit|too many requests|quota/.test(message)) {
    return new AssistantProviderError("rate_limit", "The AI provider rate limit or quota was reached.", { retryable: true });
  }
  if (/\b(3007|3008|408|504)\b|timed?\s*out|timeout|abort/.test(message)) {
    return new AssistantProviderError("timeout", "The AI provider request timed out.", { retryable: true });
  }
  if (/\b(400|7003)\b|bad request|invalid request|unsupported model/.test(message)) {
    return new AssistantProviderError("invalid_request", "The AI provider rejected the request format or model.");
  }
  return new AssistantProviderError("unavailable", "The AI provider is temporarily unavailable.", { retryable: true });
}

function truncateUtf16(value, maxUnits) {
  let end = 0;
  let units = 0;
  for (const character of value) {
    const width = character.length;
    if (units + width > maxUnits) break;
    units += width;
    end += width;
  }
  return value.slice(0, end);
}

export function createAssistantProvider(env) {
  const binding = env?.AI;
  if (!binding || typeof binding.run !== "function") return null;

  const model = safeModel(env.AI_MODEL);
  const requestTimeoutMs = configuredRequestTimeout(env);
  return Object.freeze({
    provider: "cloudflare-workers-ai",
    model,
    capabilities: Object.freeze({
      streaming: true,
      requestTimeout: true,
      streamTimeout: false,
      cancellation: false
    }),
    requestTimeoutMs,
    retryPolicy: Object.freeze({
      maxAttempts: 1,
      automatic: false
    }),
    async generate({ messages, maxTokens = MAX_OUTPUT_TOKENS } = {}) {
      if (
        !Array.isArray(messages) ||
        messages.length < 1 ||
        messages.length > MAX_MESSAGES ||
        !messages.every(item =>
          item &&
          ["system", "user", "assistant"].includes(item.role) &&
          typeof item.content === "string" &&
          item.content.length <= 8000
        )
      ) {
        throw new AssistantProviderError("invalid_request", "The normalized AI request is invalid.");
      }

      const boundedTokens = Number.isInteger(maxTokens)
        ? Math.min(MAX_OUTPUT_TOKENS, Math.max(1, maxTokens))
        : MAX_OUTPUT_TOKENS;

      let result;
      let timeoutHandle;
      try {
        const inference = binding.run(model, {
          messages,
          max_completion_tokens: boundedTokens,
          ...(model === DEFAULT_MODEL ? { chat_template_kwargs: { enable_thinking: false } } : {})
        }, {
          rejectIfBusy: true
        });

        // Bound how long this request waits. The Workers AI binding does not
        // expose cancellation here, so the underlying inference may continue.
        const deadline = new Promise((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new AssistantProviderError(
              "timeout",
              "The AI provider request exceeded its response deadline.",
              { retryable: true }
            ));
          }, requestTimeoutMs);
        });
        result = await Promise.race([inference, deadline]);
      } catch (error) {
        if (error instanceof AssistantProviderError) throw error;
        throw classifyAssistantProviderError(error);
      } finally {
        if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
      }

      const text = extractText(result);
      if (!text) {
        throw new AssistantProviderError("empty_response", "The AI provider returned no usable text.");
      }

      return Object.freeze({
        provider: "cloudflare-workers-ai",
        model,
        text: truncateUtf16(text, 3000),
        usage: normalizeUsage(result)
      });
    },
    async stream({ messages, maxTokens = MAX_OUTPUT_TOKENS } = {}) {
      if (
        !Array.isArray(messages) ||
        messages.length < 1 ||
        messages.length > MAX_MESSAGES ||
        !messages.every(item =>
          item &&
          ["system", "user", "assistant"].includes(item.role) &&
          typeof item.content === "string" &&
          item.content.length <= 8000
        )
      ) {
        throw new AssistantProviderError("invalid_request", "The normalized AI request is invalid.");
      }

      const boundedTokens = Number.isInteger(maxTokens)
        ? Math.min(MAX_OUTPUT_TOKENS, Math.max(1, maxTokens))
        : MAX_OUTPUT_TOKENS;

      let result;
      let timeoutHandle;
      try {
        const inference = binding.run(model, {
          messages,
          max_completion_tokens: boundedTokens,
          stream: true,
          ...(model === DEFAULT_MODEL ? { chat_template_kwargs: { enable_thinking: false } } : {})
        }, {
          rejectIfBusy: true
        });
        const deadline = new Promise((_, reject) => {
          timeoutHandle = setTimeout(() => {
            reject(new AssistantProviderError(
              "timeout",
              "The AI provider stream exceeded its response deadline.",
              { retryable: true }
            ));
          }, requestTimeoutMs);
        });
        result = await Promise.race([inference, deadline]);
      } catch (error) {
        if (error instanceof AssistantProviderError) throw error;
        throw classifyAssistantProviderError(error);
      } finally {
        if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
      }

      if (!result || typeof result.getReader !== "function") {
        throw new AssistantProviderError(
          "stream_unavailable",
          "The AI provider did not return a readable stream.",
          { retryable: true }
        );
      }
      return result;
    }
  });
}

export const assistantProviderDefaults = Object.freeze({
  model: DEFAULT_MODEL,
  maxOutputTokens: MAX_OUTPUT_TOKENS,
  maxMessages: MAX_MESSAGES,
  requestTimeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
  maxRequestTimeoutMs: MAX_REQUEST_TIMEOUT_MS
});
