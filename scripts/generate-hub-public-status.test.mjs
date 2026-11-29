import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildHubPublicStatus,
  buildEcosystemPublicStatus,
  ECOSYSTEM_PROJECTS,
  HUB_REPOSITORY_URL,
  MAX_RESPONSE_BYTES,
} from "./generate-hub-public-status.mjs";

const commitSha = "a".repeat(40);
const ciUrl = "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/actions/runs/123";
const commitUrl = "https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/commit/" + commitSha;

function jsonResponse(value) {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

test("public Hub snapshot exposes only allowlisted repository and CI metadata", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.headers["User-Agent"], "MR_SIAVASH_AI-public-status");
    if (String(url).endsWith("/commits/main")) {
      return jsonResponse({
        sha: commitSha,
        html_url: commitUrl,
        commit: { author: { date: "2026-11-09T10:00:00Z", name: "private author" }, message: "private commit message" },
        author: { login: "private-login" },
      });
    }
    return jsonResponse({
      workflow_runs: [
        {
          name: "OpenCode Agent",
          head_branch: "main",
          head_sha: commitSha,
          status: "completed",
          conclusion: "failure",
          updated_at: "2026-11-09T10:01:00Z",
          html_url: ciUrl,
        },
        {
          name: "CI",
          head_branch: "main",
          head_sha: commitSha,
          status: "completed",
          conclusion: "success",
          updated_at: "2026-11-09T10:02:00Z",
          html_url: ciUrl,
          actor: { login: "private-login" },
        },
      ],
    });
  };

  const result = await buildHubPublicStatus({
    fetchImpl,
    now: () => new Date("2026-11-09T10:03:00Z"),
  });

  assert.equal(result.schema, "mr-siavash-hub-public-status");
  assert.equal(result.version, 1);
  assert.equal(result.generated_at, "2026-11-09T10:03:00.000Z");
  assert.equal(result.source, "github-public-api");
  assert.equal(result.project.repository_url, HUB_REPOSITORY_URL);
  assert.equal(result.repository.state, "available");
  assert.equal(result.repository.latest_commit.short_sha, "aaaaaaa");
  assert.equal(result.repository.latest_commit.url, commitUrl);
  assert.equal(result.quality.state, "available");
  assert.equal(result.quality.latest_ci.name, "CI");
  assert.equal(result.quality.latest_ci.conclusion, "success");
  assert.equal(result.quality.latest_ci.matches_latest_commit, true);
  assert.equal(result.runtime.state, "not_connected");
  assert.equal(calls.length, 2);
  assert.ok(calls.every(call => call.url.startsWith("https://api.github.com/repos/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/")));
  assert.doesNotMatch(JSON.stringify(result), /private author|private commit message|private-login|OPENROUTER_API_KEY/);
});

test("snapshot marks an older CI result as not matching the latest commit", async () => {
  const fetchImpl = async url => {
    if (String(url).endsWith("/commits/main")) {
      return jsonResponse({
        sha: commitSha,
        html_url: commitUrl,
        commit: { author: { date: "2026-11-09T10:00:00Z" } },
      });
    }
    return jsonResponse({
      workflow_runs: [{
        name: "CI",
        head_branch: "main",
        head_sha: "b".repeat(40),
        status: "in_progress",
        conclusion: null,
        updated_at: "2026-11-09T10:01:00Z",
        html_url: ciUrl,
      }],
    });
  };
  const result = await buildHubPublicStatus({ fetchImpl });
  assert.equal(result.repository.state, "available");
  assert.equal(result.quality.latest_ci.matches_latest_commit, false);
});

test("unavailable or oversized public API responses fail closed to a metadata-only fallback", async () => {
  const unavailable = await buildHubPublicStatus({
    fetchImpl: async () => { throw new Error("network detail must not escape"); },
  });
  assert.equal(unavailable.source, "repository-fallback");
  assert.equal(unavailable.repository.state, "unavailable");
  assert.equal(unavailable.quality.state, "unavailable");
  assert.equal(unavailable.runtime.state, "not_connected");
  assert.doesNotMatch(JSON.stringify(unavailable), /network detail|token|secret/i);

  const limited = await buildHubPublicStatus({
    fetchImpl: async () => new Response("x".repeat(MAX_RESPONSE_BYTES + 1), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  });
  assert.equal(limited.source, "repository-fallback");
  assert.equal(limited.repository.latest_commit, null);
  assert.equal(limited.quality.latest_ci, null);
});


test("accepts GitHub vendor JSON and rejects non-GitHub metadata URLs", async () => {
  const vendorJson = async (value) => new Response(JSON.stringify(value), {
    status: 200,
    headers: { "content-type": "application/vnd.github+json; charset=utf-8" },
  });
  const accepted = await buildHubPublicStatus({
    fetchImpl: async url => {
      if (String(url).endsWith("/commits/main")) {
        return vendorJson({
          sha: commitSha,
          html_url: commitUrl,
          commit: { author: { date: "2026-11-09T10:00:00Z" } },
        });
      }
      return vendorJson({
        workflow_runs: [{
          name: "CI",
          head_branch: "main",
          head_sha: commitSha,
          status: "completed",
          conclusion: "success",
          updated_at: "2026-11-09T10:01:00Z",
          html_url: ciUrl,
        }],
      });
    },
  });
  assert.equal(accepted.source, "github-public-api");
  assert.equal(accepted.repository.latest_commit.short_sha, "aaaaaaa");
  assert.equal(accepted.quality.latest_ci.conclusion, "success");

  const rejected = await buildHubPublicStatus({
    fetchImpl: async url => {
      if (String(url).endsWith("/commits/main")) {
        return jsonResponse({
          sha: commitSha,
          html_url: "https://attacker.example/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/commit/" + commitSha,
          commit: { author: { date: "2026-11-09T10:00:00Z" } },
        });
      }
      return jsonResponse({
        workflow_runs: [{
          name: "CI",
          head_branch: "main",
          head_sha: commitSha,
          status: "completed",
          conclusion: "success",
          updated_at: "2026-11-09T10:01:00Z",
          html_url: "https://attacker.example/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/actions/runs/123",
        }],
      });
    },
  });
  assert.equal(rejected.source, "repository-fallback");
  assert.equal(rejected.repository.latest_commit, null);
  assert.equal(rejected.quality.latest_ci, null);
});


test("ecosystem snapshot exposes allowlisted commit and CI metadata for all four repositories", async () => {
  const calls = [];
  const shas = {
    site: "a".repeat(40),
    hub: "b".repeat(40),
    agent: "d".repeat(40),
    telegram: "c".repeat(40),
  };
  const fetchImpl = async (url, options) => {
    const target = String(url);
    calls.push({ url: target, options });
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.headers["User-Agent"], "MR_SIAVASH_AI-public-status");
    const project = ECOSYSTEM_PROJECTS.find(item => target.includes("/" + item.repository + "/"));
    assert.ok(project, target);
    const sha = shas[project.id];
    if (target.endsWith("/commits/main")) {
      return jsonResponse({
        sha,
        html_url: project.repository_url + "/commit/" + sha,
        commit: { author: { date: "2026-11-24T10:00:00Z", name: "private author" }, message: "private commit message" },
        author: { login: "private-login" },
      });
    }
    return jsonResponse({
      workflow_runs: [{
        name: project.ci_workflow,
        head_branch: "main",
        head_sha: sha,
        status: "completed",
        conclusion: "success",
        updated_at: "2026-11-24T10:01:00Z",
        html_url: project.repository_url + "/actions/runs/123",
        actor: { login: "private-login" },
      }],
    });
  };

  const result = await buildEcosystemPublicStatus({
    fetchImpl,
    now: () => new Date("2026-11-24T10:02:00Z"),
  });

  assert.equal(result.schema, "mr-siavash-ecosystem-public-status");
  assert.equal(result.version, 2);
  assert.equal(result.generated_at, "2026-11-24T10:02:00.000Z");
  assert.equal(result.source, "github-public-api");
  assert.equal(result.projects.length, 4);
  assert.equal(calls.length, 8);
  for (const project of ECOSYSTEM_PROJECTS) {
    const record = result.projects.find(item => item.id === project.id);
    assert.ok(record);
    assert.equal(record.name, project.name);
    assert.equal(record.repository_url, project.repository_url);
    assert.equal(record.repository.latest_commit.short_sha, shas[project.id].slice(0, 7));
    assert.equal(record.quality.latest_ci.name, project.ci_workflow);
    assert.equal(record.quality.latest_ci.conclusion, "success");
    assert.equal(record.quality.latest_ci.matches_latest_commit, true);
    assert.equal(record.runtime.state, "not_connected");
  }
  assert.doesNotMatch(JSON.stringify(result), /private author|private commit message|private-login|OPENROUTER_API_KEY/);
});

test("ecosystem snapshot fails closed per repository and never exposes upstream errors or untrusted links", async () => {
  const fetchImpl = async url => {
    const target = String(url);
    if (target.includes("MR_SIAVASH_EL_AI")) {
      throw new Error("private token or secret must not escape");
    }
    const project = ECOSYSTEM_PROJECTS.find(item => target.includes("/" + item.repository + "/"));
    if (target.endsWith("/commits/main")) {
      const sha = "d".repeat(40);
      return jsonResponse({
        sha,
        html_url: "https://attacker.example/" + project.repository + "/commit/" + sha,
        commit: { author: { date: "2026-11-24T10:00:00Z" } },
      });
    }
    return jsonResponse({ workflow_runs: [] });
  };

  const result = await buildEcosystemPublicStatus({ fetchImpl });
  const telegram = result.projects.find(item => item.id === "telegram");
  const site = result.projects.find(item => item.id === "site");
  assert.equal(result.source, "repository-fallback");
  assert.equal(telegram.repository.state, "unavailable");
  assert.equal(telegram.quality.state, "unavailable");
  assert.equal(site.repository.latest_commit, null);
  assert.equal(site.quality.latest_ci, null);
  assert.equal(result.projects.every(item => item.runtime.state === "not_connected"), true);
  assert.doesNotMatch(JSON.stringify(result), /private token|secret must not escape|attacker\.example/);
});

test("ecosystem public status v2 schema and fallback enumerate exactly the four canonical products", async () => {
  const schema = JSON.parse(
    await readFile(new URL("../schemas/ecosystem-public-status.schema.json", import.meta.url), "utf8"),
  );
  const fallback = JSON.parse(
    await readFile(new URL("../ecosystem-status.json", import.meta.url), "utf8"),
  );
  const expected = new Set([
    "MR_SIAVASH_AI",
    "MR_SIAVASH_EL_AGENT",
    "MR_SIAVASH_EL_AI",
    "MR_SIAVASH_HUB_AI",
  ]);

  assert.equal(schema.properties.version.const, 2);
  assert.equal(schema.properties.projects.minItems, 4);
  assert.equal(schema.properties.projects.maxItems, 4);
  assert.deepEqual(new Set(schema.properties.projects.items.properties.name.enum), expected);
  assert.equal(fallback.version, 2);
  assert.equal(fallback.projects.length, 4);
  assert.deepEqual(new Set(fallback.projects.map(project => project.name)), expected);
  assert.ok(fallback.projects.every(project => project.runtime.state === "not_connected"));
});
