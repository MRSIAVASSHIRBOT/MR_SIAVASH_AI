import test from "node:test";
import assert from "node:assert/strict";
import {
  AssistantProviderError,
  assistantProviderDefaults,
  classifyAssistantProviderError,
  createAssistantProvider
} from "../src/assistant-provider.js";

test("provider adapter stays disabled without an AI binding", () => {
  assert.equal(createAssistantProvider({}), null);
  assert.equal(createAssistantProvider({ AI: {} }), null);
});

test("provider adapter uses a safe default model and a reasoning-safe bounded token budget", async () => {
  let call;
  const provider = createAssistantProvider({
    AI: { run: async (model, input, options) => {
      call = { model, input, options };
      return { response: "پاسخ تأییدشده" };
    } }
  });
  assert.equal(provider.provider, "cloudflare-workers-ai");
  assert.equal(provider.model, assistantProviderDefaults.model);
  assert.equal(assistantProviderDefaults.maxOutputTokens, 512);
  assert.equal(assistantProviderDefaults.requestTimeoutMs, 60_000);
  assert.equal(assistantProviderDefaults.maxRequestTimeoutMs, 60_000);
  const result = await provider.generate({ messages: [{ role: "user", content: "سلام" }], maxTokens: 4096 });
  assert.equal(call.model, assistantProviderDefaults.model);
  assert.equal(call.input.max_completion_tokens, 512);
  assert.equal(Object.hasOwn(call.input, "max_tokens"), false);
  assert.deepEqual(call.options, { rejectIfBusy: true });
  assert.deepEqual(call.input.chat_template_kwargs, { enable_thinking: false });
  assert.equal(result.text, "پاسخ تأییدشده");
  assert.equal(result.usage, null);
});

test("provider adapter uses the configured token budget when no override is supplied", async () => {
  let input;
  const provider = createAssistantProvider({
    AI: { run: async (_model, value, options) => { input = { ...value, options }; return { response: "ok" }; } }
  });
  await provider.generate({ messages: [{ role: "user", content: "hello" }] });
  assert.equal(input.max_completion_tokens, assistantProviderDefaults.maxOutputTokens);
  assert.deepEqual(input.options, { rejectIfBusy: true });
  assert.deepEqual(input.chat_template_kwargs, { enable_thinking: false });
});

test("provider adapter accepts only a valid Workers AI model identifier", async () => {
  let selected;
  const provider = createAssistantProvider({
    AI_MODEL: "openai/gpt-4.1",
    AI: { run: async model => { selected = model; return "ok"; } }
  });
  await provider.generate({ messages: [{ role: "user", content: "hello" }] });
  assert.equal(selected, assistantProviderDefaults.model);
});

test("provider adapter does not send GLM-specific options to another valid model", async () => {
  let call;
  const provider = createAssistantProvider({
    AI_MODEL: "@cf/meta/llama-3.1-8b-instruct",
    AI: { run: async (model, input, options) => { call = { model, input, options }; return "ok"; } }
  });
  await provider.generate({ messages: [{ role: "user", content: "hello" }] });
  assert.equal(call.model, "@cf/meta/llama-3.1-8b-instruct");
  assert.equal(call.input.max_completion_tokens, 512);
  assert.deepEqual(call.options, { rejectIfBusy: true });
  assert.equal(Object.hasOwn(call.input, "chat_template_kwargs"), false);
});

test("provider adapter normalizes Workers AI and OpenAI-compatible response envelopes", async () => {
  const outputs = [
    [{ output_text: "first" }, "first"],
    [{ result: { response: "second" } }, "second"],
    [{ choices: [{ message: { content: "third" } }] }, "third"],
    [{ result: { choices: [{ message: { content: "fourth" } }] } }, "fourth"],
    [{ message: { content: [{ type: "text", text: "fifth" }] } }, "fifth"],
    [{ result: { message: { content: "sixth" } } }, "sixth"]
  ];
  for (const [output, expected] of outputs) {
    const provider = createAssistantProvider({ AI: { run: async () => output } });
    const result = await provider.generate({ messages: [{ role: "user", content: "hello" }] });
    assert.equal(result.text, expected);
  }

  const provider = createAssistantProvider({
    AI: { run: async () => ({
      response: "usage",
      usage: { prompt_tokens: 12, completion_tokens: 5, total_tokens: 17, internal_detail: "ignored" }
    }) }
  });
  const result = await provider.generate({ messages: [{ role: "user", content: "hello" }] });
  assert.deepEqual(result.usage, { inputTokens: 12, outputTokens: 5, totalTokens: 17 });
});

test("provider adapter rejects invalid message envelopes before calling the binding", async () => {
  let called = false;
  const provider = createAssistantProvider({ AI: { run: async () => { called = true; return "unexpected"; } } });
  await assert.rejects(
    provider.generate({ messages: [{ role: "tool", content: "not allowed" }] }),
    error => error instanceof AssistantProviderError && error.category === "invalid_request"
  );
  assert.equal(called, false);
});

test("provider adapter reports empty model output as a typed error without treating reasoning as user-facing text", async () => {
  const provider = createAssistantProvider({
    AI: { run: async () => ({ response: "  ", reasoning: "internal reasoning only" }) }
  });
  await assert.rejects(
    provider.generate({ messages: [{ role: "user", content: "hello" }] }),
    error => error instanceof AssistantProviderError && error.category === "empty_response"
  );
});

test("provider errors are normalized without exposing upstream details", () => {
  const cases = [
    ["401 invalid token", "authentication", false],
    ["HTTP 429 rate limit", "rate_limit", true],
    ["504 request timeout", "timeout", true],
    ["Cloudflare Workers AI error 3007", "timeout", true],
    ["Cloudflare Workers AI error 3008", "timeout", true],
    ["400 unsupported model", "invalid_request", false],
    ["7003 User Input Error", "invalid_request", false],
    ["upstream unavailable", "unavailable", true]
  ];
  for (const [message, category, retryable] of cases) {
    const error = classifyAssistantProviderError(new Error(message));
    assert.equal(error.category, category);
    assert.equal(error.retryable, retryable);
    assert.doesNotMatch(error.message, /invalid token|HTTP 429|504 request timeout|3007|3008|400 unsupported model/i);
  }
});

test("provider adapter makes retry, timeout and cancellation limits explicit", () => {
  const provider = createAssistantProvider({ AI: { run: async () => "ok" } });
  assert.deepEqual(provider.retryPolicy, { maxAttempts: 1, automatic: false });
  assert.deepEqual(provider.capabilities, {
    streaming: true,
    requestTimeout: true,
    streamTimeout: false,
    cancellation: false
  });
});


test("provider output truncation never splits a UTF-16 surrogate pair", async () => {
  const outputs = [
    "a".repeat(2999) + "😀" + "tail",
    "a".repeat(2998) + "😀" + "tail"
  ];
  let index = 0;
  const provider = createAssistantProvider({
    AI: { run: async () => ({ response: outputs[index++] }) }
  });

  const withoutRoomForPair = await provider.generate({
    messages: [{ role: "user", content: "hello" }]
  });
  assert.equal(withoutRoomForPair.text, "a".repeat(2999));
  assert.equal(withoutRoomForPair.text.length, 2999);

  const exactBoundary = await provider.generate({
    messages: [{ role: "user", content: "hello" }]
  });
  assert.equal(exactBoundary.text, "a".repeat(2998) + "😀");
  assert.equal(exactBoundary.text.length, 3000);
});


test("provider adapter bounds stalled inference and reports that it cannot cancel provider work", async () => {
  let calls = 0;
  const provider = createAssistantProvider({
    AI_REQUEST_TIMEOUT_MS: "1000",
    AI: {
      run: async () => {
        calls += 1;
        return new Promise(() => {});
      }
    }
  });

  assert.equal(provider.requestTimeoutMs, 1000);
  assert.equal(provider.capabilities.requestTimeout, true);
  assert.equal(provider.capabilities.cancellation, false);
  await assert.rejects(
    provider.generate({ messages: [{ role: "user", content: "hello" }] }),
    error => error instanceof AssistantProviderError &&
      error.category === "timeout" &&
      error.retryable === true
  );
  assert.equal(calls, 1);
});

test("provider adapter clamps configured inference deadlines and defaults invalid values", () => {
  const minimum = createAssistantProvider({
    AI_REQUEST_TIMEOUT_MS: "1",
    AI: { run: async () => "ok" }
  });
  const maximum = createAssistantProvider({
    AI_REQUEST_TIMEOUT_MS: "90000",
    AI: { run: async () => "ok" }
  });
  const defaulted = createAssistantProvider({
    AI_REQUEST_TIMEOUT_MS: "invalid",
    AI: { run: async () => "ok" }
  });

  assert.equal(minimum.requestTimeoutMs, 1000);
  assert.equal(maximum.requestTimeoutMs, 60_000);
  assert.equal(defaulted.requestTimeoutMs, 60_000);
});

test("provider streaming requests the bounded Workers AI stream and returns its readable body", async () => {
  let call;
  const upstream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"سلام"}}]}\\n\\n'));
      controller.close();
    }
  });
  const provider = createAssistantProvider({
    AI: {
      run: async (model, input, options) => {
        call = { model, input, options };
        return upstream;
      }
    }
  });
  assert.equal(provider.capabilities.streaming, true);
  assert.equal(provider.capabilities.cancellation, false);
  const stream = await provider.stream({
    messages: [{ role: "user", content: "سلام" }],
    maxTokens: 900
  });
  assert.equal(stream, upstream);
  assert.equal(call.model, assistantProviderDefaults.model);
  assert.equal(call.input.stream, true);
  assert.equal(call.input.max_completion_tokens, 512);
  assert.deepEqual(call.input.chat_template_kwargs, { enable_thinking: false });
  assert.deepEqual(call.options, { rejectIfBusy: true });
});

test("provider streaming rejects malformed message envelopes before the AI binding is called", async () => {
  let called = false;
  const provider = createAssistantProvider({
    AI: { run: async () => { called = true; return new ReadableStream(); } }
  });
  await assert.rejects(
    provider.stream({ messages: [{ role: "tool", content: "untrusted" }] }),
    error => error instanceof AssistantProviderError && error.category === "invalid_request"
  );
  assert.equal(called, false);
});

test("provider streaming rejects a non-streaming provider response with a typed error", async () => {
  const provider = createAssistantProvider({ AI: { run: async () => ({ response: "buffered" }) } });
  await assert.rejects(
    provider.stream({ messages: [{ role: "user", content: "hello" }] }),
    error => error instanceof AssistantProviderError && error.category === "stream_unavailable"
  );
});
