import test from "node:test";
import assert from "node:assert/strict";
import { createAssistantProvider } from "../cloudflare/gateway/src/assistant-provider.js";

const messages = [
  { role: "system", content: "Answer only from verified context." },
  { role: "user", content: "How does the public assistant work?" }
];

test("Workers AI adapter exposes a bounded readable stream without claiming cancellation", async () => {
  let captured;
  const provider = createAssistantProvider({
    AI_MODEL: "@cf/zai-org/glm-4.7-flash",
    AI: {
      run: async (model, input, options) => {
        captured = { model, input, options };
        return new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode("data: {\"response\":\"hello\"}\\n\\n"));
            controller.close();
          }
        });
      }
    }
  });
  assert.equal(provider.capabilities.streaming, true);
  assert.equal(provider.capabilities.requestTimeout, true);
  assert.equal(provider.capabilities.streamTimeout, false);
  assert.equal(provider.capabilities.cancellation, false);

  const stream = await provider.stream({ messages, maxTokens: 64 });
  assert.equal(stream instanceof ReadableStream, true);
  assert.equal(captured.model, "@cf/zai-org/glm-4.7-flash");
  assert.equal(captured.input.stream, true);
  assert.equal(captured.input.max_completion_tokens, 64);
  assert.equal(captured.options.rejectIfBusy, true);
  const reader = stream.getReader();
  const first = await reader.read();
  assert.equal(new TextDecoder().decode(first.value), "data: {\"response\":\"hello\"}\\n\\n");
  assert.equal((await reader.read()).done, true);
});

test("stream adapter rejects invalid normalized message envelopes before provider invocation", async () => {
  let called = false;
  const provider = createAssistantProvider({
    AI: {
      run: async () => {
        called = true;
        return new ReadableStream();
      }
    }
  });
  await assert.rejects(
    provider.stream({ messages: [{ role: "system", content: "x" }, { role: "tool", content: "unsafe" }] }),
    error => error?.category === "invalid_request"
  );
  await assert.rejects(
    provider.stream({ messages: Array.from({ length: 11 }, () => ({ role: "user", content: "x" })) }),
    error => error?.category === "invalid_request"
  );
  assert.equal(called, false);
});

test("public stream capability remains distinct from the JSON Gateway contract", async () => {
  const worker = await (await import("node:fs/promises")).readFile(
    new URL("../cloudflare/gateway/src/index.js", import.meta.url), "utf8"
  );
  const contract = await (await import("node:fs/promises")).readFile(
    new URL("../docs/backend/openapi.yaml", import.meta.url), "utf8"
  );
  assert.match(worker, /provider\.generate\(\{messages\}\)/);
  assert.doesNotMatch(worker, /provider\.stream\(/);
  assert.match(contract, /POST \/v1\/assistant\/chat/);
  assert.match(contract, /bounded JSON response/);
  assert.doesNotMatch(contract, /text\/event-stream/);
});
