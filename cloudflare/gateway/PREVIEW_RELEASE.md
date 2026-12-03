# Gateway preview release

This workflow deploys only the isolated Preview Worker. It never targets the Production Worker or Production D1 database.

## Latest live Preview state — 2026-12-03

**Preview release accepted.**

The latest automatic release is GitHub Actions run [47197158809](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/47197158809), triggered by the reviewed `main` commit `39b5458d597e8d2df6f68f95a5d33325dc55dac3`. The workflow completed successfully and its runtime acceptance gate passed.

- Active Preview Worker: `mr-siavash-ai-gateway-preview`, version **v16** (`066c8381-c6d1-4956-bdbf-28e79df61c80`), serving **100%** of Preview traffic. Its `workers/tag` annotation and release message both identify the exact `main` commit above.
- Preview D1 migration ledger contains **0001–0009**, including migrations 0006–0009.
- Preview query-string redaction is enabled: script-level observability reads back `enabled=true`, `redact_query_string=true`, logs enabled, and invocation logs enabled.
- Preview bindings point to the isolated D1 database `a764f930-430f-4898-a0b6-b57f5caf9c78` and the Workers AI model `@cf/zai-org/glm-4.7-flash`; support retention is 90 days and the daily `0 3 * * *` UTC Cron schedule is present.
- Runtime acceptance passed: health liveness and readiness, nine-module catalog, trusted-origin CORS preflight, and grounded SSE AI response (`ai_streaming`, two verified sources, 736 response characters).
- Production remains unchanged: Worker version `62e8a337-d804-4748-8bb2-d5e0180ee2f8` still receives 100% of Production traffic with query-string redaction enabled. Production D1 still records migrations **0001–0005** only.

The previous failed Preview attempts were safely rolled back to v10. The successful v16 deployment above supersedes those earlier failed candidates. All deployment and migration operations in this release targeted Preview only; no Production deployment, migration, or settings change was performed.


## One-time Cloudflare preparation

A dedicated D1 database named `mr-siavash-ai-preview` is provisioned in the WEUR region and isolated from Production and GShop.

- Cloudflare account ID (non-secret): `ae50292f7e60c0d6d0052727e61c4033`.
- Preview D1 database ID (non-secret): `a764f930-430f-4898-a0b6-b57f5caf9c78`.
- Configure the GitHub Actions environment named `gateway-preview` with either `CLOUDFLARE_API_TOKEN` (preferred; consistent with the Production workflow's secret name) or `CF_API_TOKEN`, scoped to the Workers Scripts and D1 operations required by this workflow. The Preview workflow accepts either name and maps it to its internal `CF_API_TOKEN` variable. The secret value must be a Cloudflare API token with the Preview Worker and Preview D1 permissions required below; never place the token in repository files or logs.

The Preview Worker `mr-siavash-ai-gateway-preview` uses Cloudflare's native Workers AI binding `AI` with `AI_MODEL=@cf/zai-org/glm-4.7-flash`. This is a platform binding, not a separately configured external-provider API-key or service-token binding. The selected GitHub Actions secret is used only by the release job for Cloudflare control-plane operations; it is not a runtime Worker binding.

Query-string redaction is enforced through Cloudflare's Worker Script Settings API. The release PATCH sends `observability: { enabled: true, redact_query_string: true }`, then performs an independent GET and requires `result.observability.redact_query_string === true` before acceptance. The script-settings endpoint is separate from the version-settings endpoint: binding verification reads `/settings`, while the security flag is read from `/script-settings`. Cloudflare removes query strings from request URLs in logs and traces. This does not sanitize arbitrary values manually written by Worker code, so application logs must still avoid secrets, tokens, and request bodies.

The Worker also uses the isolated Preview D1 binding `DB`, a 90-day support-retention policy, and the daily `0 3 * * *` UTC Cron schedule. The release workflow sets `keep_vars: true` and verifies the dashboard-managed administrator configuration remains present: `ADMIN_EMAILS`, `CF_ACCESS_TEAM_DOMAIN`, and `CF_ACCESS_AUD`. A dedicated Cloudflare Access self-hosted application protects `/admin` and `/v1/admin/*`; the Worker independently verifies the Access JWT signature, issuer, audience, expiry, not-before time, and administrator allowlist.

## D1 migration contract

The 2026-12-03 live read-only audit confirms that the Preview D1 ledger records migrations **0001–0009**. The official Preview workflow applies pending migrations to the isolated Preview database only and verifies the 0004 through 0009 ledger entries and required support, audit, content, and privacy-safe analytics tables before deploying the Worker. Production D1 remains on migrations **0001–0005**; these Preview operations do not apply or imply Production migrations.

A green isolated SQLite migration test proves the repository migration chain, not the state of a remote D1 database. Read `docs/RELEASE_STATUS.md` and re-check the Cloudflare control plane before making a new release decision; do not infer remote migration state from GitHub CI alone.

## Release and acceptance

The `gateway-preview.yml` workflow supports both manual dispatch (`workflow_dispatch`) and automatic Preview release on pushes to `main` that change the workflow, `cloudflare/gateway/**`, or the Preview version resolver/metadata verifier scripts. Unrelated site-only and documentation-only changes do not trigger this release. The same workflow can also be started manually from the current `main` branch. Each run captures the existing Preview traffic split and Cron schedules for rollback, applies pending migrations to Preview D1 only, deploys the reviewed Worker source, enforces and reads back script-level query-string redaction, separately verifies version bindings, and checks the AI binding, isolated D1 binding, Access variables, retention configuration, and daily schedule.

The Preview release acceptance requires successful liveness and D1 readiness checks, the nine-module public catalog, the trusted-origin CORS preflight, and one successful `ai_grounded` response with a non-empty answer and at least one verified source. This proves that the configured Workers AI integration can actually complete an inference. A `knowledge_fallback` response is a valid runtime resilience mode, but it does not prove that a new Preview candidate can call Workers AI; therefore it does not satisfy this stricter release gate. A failed post-deployment acceptance check triggers restoration of the captured Preview traffic split and Cron schedules.

The assistant provider also applies a **60,000 ms response deadline**, configurable using the non-secret `AI_REQUEST_TIMEOUT_MS` Worker variable from **1,000 ms** up to a hard maximum of **60,000 ms**. This budget accommodates the approximately 39-second successful Preview assistant request observed on 2026-11-20 while retaining at least 15 seconds before the 75-second Gateway request ceiling. If inference exceeds this budget, the request falls back to verified site knowledge rather than waiting indefinitely. This deadline bounds the response wait; it does **not** claim to cancel an inference that has already started, and the provider never automatically retries it. The Preview release gate still requires an actual `ai_grounded` response.

The recurring `gateway-preview-smoke.yml` workflow serves a different purpose: it monitors whether the deployed API remains useful under normal operation and temporary provider-capacity pressure. It accepts both `ai_grounded` and `knowledge_fallback`, but still requires a non-empty answer, at least one source, `handoff` not set to `true`, and a `request_id`. This permits the deterministic knowledge path to keep the public assistant available when Workers AI temporarily rejects inference.

## Release boundary

- Static GitHub Pages deployment is independent.
- Production Worker and Production D1 are never referenced by the Preview release workflow.
- Do not add Production secrets to the `gateway-preview` environment.
- A successful Preview is necessary but not sufficient for Production. Authentication, administrator Access JWT verification, support ticket lifecycle, privacy/retention, backup/restore, tenant isolation, and rollback still require their separate acceptance checks and explicit Production release approval.

The workflow pins Wrangler to `4.45.0` and uses Node.js 22. Its generated Wrangler configuration and rollback snapshot live only in the runner's temporary directory and are not committed.


## Preview acceptance diagnostics

The Preview release reports each acceptance check independently: `health.live`, `health.ready` (including D1 readiness and retention), `modules.catalog`, `cors.preflight`, and `assistant.workers-ai`. A failing check emits its exact contract name, HTTP status when available, and a bounded/redacted error summary. The assistant diagnostic records only response mode, source count, answer character count, and request ID; it never prints the generated answer or full response body. Each network request has an explicit timeout, and the Workers AI inference remains a single attempt (no automatic retry).
