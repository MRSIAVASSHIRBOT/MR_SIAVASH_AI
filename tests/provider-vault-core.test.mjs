import test from "node:test";
import assert from "node:assert/strict";
import {
  PROVIDERS, createVault, unlockVault, updateVault, callProvider
} from "../assets/js/provider-vault-core.mjs";

const sampleProfile = {
  id: "profile-test-0001",
  provider: "gemini",
  label: "Gemini personal",
  model: "gemini-3.5-flash-lite",
  apiKey: "PRIVATE_TEST_KEY_123456",
  addedAt: "2026-12-02T00:00:00.000Z"
};

test("vault uses a non-extractable AES-GCM key and encrypted-only stored payload", async () => {
  const vault = await createVault("A very private passphrase 2026");
  const encrypted = await updateVault(vault.record, vault.cryptoKey, [sampleProfile]);
  assert.equal(encrypted.algorithm, "AES-GCM-256");
  assert.equal(encrypted.kdf, "PBKDF2-SHA256");
  assert.equal(encrypted.ciphertext.includes(sampleProfile.apiKey), false);
  assert.equal(encrypted.salt.length > 0, true);
  assert.equal(encrypted.iv.length > 0, true);
  assert.equal(vault.cryptoKey.extractable, false);
});

test("vault round-trips profiles and rejects an incorrect passphrase", async () => {
  const created = await createVault("Another strong passphrase 2026");
  const record = await updateVault(created.record, created.cryptoKey, [sampleProfile]);
  const opened = await unlockVault("Another strong passphrase 2026", record);
  assert.equal(opened.profiles.length, 1);
  assert.equal(opened.profiles[0].apiKey, sampleProfile.apiKey);
  await assert.rejects(() => unlockVault("wrong passphrase value", record), /گذرواژه اشتباه/);
});

test("vault authenticates ciphertext and rejects a tampered record", async () => {
  const created = await createVault("Passphrase used for tamper testing");
  const record = await updateVault(created.record, created.cryptoKey, [sampleProfile]);
  const replacement = record.ciphertext[0] === "A" ? "B" : "A";
  const tampered = { ...record, ciphertext: replacement + record.ciphertext.slice(1) };
  assert.notEqual(tampered.ciphertext, record.ciphertext);
  await assert.rejects(() => unlockVault("Passphrase used for tamper testing", tampered));
});

test("profile validation only permits known providers and bounded identifiers", async () => {
  const created = await createVault("Passphrase used for provider validation");
  await assert.rejects(() => updateVault(created.record, created.cryptoKey, [{
    ...sampleProfile, provider: "unknown-provider"
  }]));
  await assert.rejects(() => updateVault(created.record, created.cryptoKey, [{
    ...sampleProfile, model: "javascript:alert(1)"
  }]));
});

test("provider catalog uses HTTPS endpoints and known authentication headers", () => {
  for (const provider of Object.values(PROVIDERS)) {
    assert.equal(new URL(provider.endpoint).protocol, "https:");
    assert.ok(["x-goog-api-key", "Authorization"].includes(provider.authHeader));
  }
});

test("Gemini request uses the Interactions API and puts the key in a header, never the URL", async () => {
  let captured;
  const result = await callProvider(sampleProfile, "سلام", {
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({ status: "completed", steps: [{ type: "thought", content: [{ type: "text", text: "این نباید نمایش داده شود." }] }, { type: "model_output", content: [{ type: "text", text: "پاسخ Gemini" }] }], usage: { total_input_tokens: 4, total_output_tokens: 6, total_tokens: 10 } }), {
        status: 200, headers: { "Content-Type": "application/json" }
      });
    }
  });
  assert.equal(captured.url, "https://generativelanguage.googleapis.com/v1beta/interactions");
  assert.equal(captured.options.headers["x-goog-api-key"], sampleProfile.apiKey);
  assert.equal(captured.url.includes(sampleProfile.apiKey), false);
  assert.equal(JSON.parse(captured.options.body).model, sampleProfile.model);
  assert.equal(JSON.parse(captured.options.body).store, false);
  assert.equal(result.text, "پاسخ Gemini");
  assert.equal(result.usage.inputTokens, 4);
  assert.equal(result.usage.outputTokens, 6);
  assert.equal(result.usage.totalTokens, 10);
});

test("Gemini REST parser extracts text only from model_output steps", async () => {
  const result = await callProvider(sampleProfile, "test", {
    fetchImpl: async () => new Response(JSON.stringify({
      steps: [
        { type: "thought", content: [{ type: "text", text: "internal step is not user output" }] },
        { type: "model_output", content: [{ type: "text", text: "Part one" }, { type: "text", text: "Part two" }] }
      ]
    }), { status: 200, headers: { "Content-Type": "application/json" } })
  });
  assert.equal(result.text, "Part one\nPart two");
});

test("OpenAI-compatible Groq requests use bearer headers and a bounded request", async () => {
  const profile = {
    ...sampleProfile, id: "profile-groq-0001", provider: "groq",
    model: "openai/gpt-oss-20b"
  };
  let captured;
  const result = await callProvider(profile, "test", {
    maxTokens: 100,
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({
        model: profile.model,
        choices: [{ message: { content: "Groq response" } }],
        usage: { prompt_tokens: 3, completion_tokens: 4, total_tokens: 7 }
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
  });
  assert.equal(captured.url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(captured.options.headers.Authorization, "Bearer " + profile.apiKey);
  assert.equal(JSON.parse(captured.options.body).max_tokens, 100);
  assert.equal(result.text, "Groq response");
  assert.equal(result.usage.totalTokens, 7);
});

test("OpenRouter request carries attribution headers without changing user input", async () => {
  const profile = {
    ...sampleProfile, id: "profile-openrouter1", provider: "openrouter",
    model: "openai/gpt-oss-20b"
  };
  let captured;
  await callProvider(profile, "compare me", {
    siteOrigin: "https://mrsiavasshirbot.github.io",
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({
        choices: [{ message: { content: "OpenRouter response" } }]
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
  });
  assert.equal(captured.url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(captured.options.headers.Authorization, "Bearer " + profile.apiKey);
  assert.equal(captured.options.headers["HTTP-Referer"], "https://mrsiavasshirbot.github.io");
  assert.equal(JSON.parse(captured.options.body).messages[0].content, "compare me");
});

test("provider errors never echo raw provider response bodies", async () => {
  const result = callProvider(sampleProfile, "test", {
    fetchImpl: async () => new Response(JSON.stringify({
      error: { message: "do not leak PRIVATE_TEST_KEY_123456" }
    }), { status: 401, headers: { "Content-Type": "application/json" } })
  });
  await assert.rejects(result, error => {
    assert.equal(error.code, "auth");
    assert.equal(error.message.includes(sampleProfile.apiKey), false);
    return true;
  });
});

test("provider refuses oversized prompts and malformed profile values", async () => {
  await assert.rejects(() => callProvider(sampleProfile, "x".repeat(4001)));
  await assert.rejects(() => callProvider({ ...sampleProfile, apiKey: "" }, "test"));
});
