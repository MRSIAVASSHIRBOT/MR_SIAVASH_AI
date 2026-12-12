# Production Availability Monitoring

## Architecture

The public website is a static GitHub Pages deployment. Its API is a separate Cloudflare Worker at `https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev`. Do not infer API routes from the Pages origin: paths such as `/api/health` and `/admin.html` are not Gateway routes. The administrator console is served by the Worker at `/admin` and is protected by Cloudflare Access plus Worker-side JWT verification.

## Automated monitor

`.github/workflows/production-monitor.yml` runs every 15 minutes, after relevant monitor changes are pushed to `main`, and on manual dispatch. The pull-request path filter runs the diagnostic test contract before merge. It checks:
- Persian homepage metadata and the primary published static routes.
- Gateway liveness and readiness, including the D1 readiness dependency.
- Module directory and published-only content list contract (no draft rows and no body in list responses).
- Anonymous denial for the administrator console, dashboard and analytics API.
- Support ticket consent and analytics consent gates without creating records.
- Any failure exits non-zero and raises a GitHub Actions workflow failure notification. No third-party webhook or external alert destination is configured.

The monitor intentionally does not send an AI inference request, create a support ticket, publish content, read private records, or mutate infrastructure. AI inference is checked by the protected release workflow when the Workers AI smoke option is explicitly enabled.

## Verified infrastructure snapshot — 2026-12-12

- Current Website main is `ed27c232dfec817498856e74951a5efcb524b4bc`; Pages deployment passed in run [48975002153](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/48975002153).
- Production Gateway Worker remains version 15 with 100% traffic. The active deployment/source annotation are unchanged from the 2026-12-10 read-back; the checked runtime source files remain identical to current main.
- Production D1 migration ledger remains 0001–0009; this refresh used SELECT-only reads.
- The last full endpoint monitor remains run [48405756451](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/48405756451) on the 2026-12-10 mainline. The 2026-12-12 workflow refresh did not run the monitor again, so this is not a new endpoint probe.
- PR #367 changed only pinned `actions/setup-node` references and did not deploy or alter the Gateway Worker, D1, secrets, Access policies or traffic.

## Verified infrastructure snapshot — 2026-12-10

This read-back supersedes the older Worker version/monitor status below where they conflict.

- Production Worker `mr-siavash-ai-gateway`: active version **v15**, ID `baaa89bf-d25f-4710-996f-2f2d670b4111`, deployment `90387cec-a350-40a5-9ed2-80a5e5c53d2e`, 100% traffic.
- The Worker annotation is `380aeeb3e61e65e172d178bf254669c95a805ab0`. The current `main` versions of `cloudflare/gateway/src/index.js` and `cloudflare/gateway/src/assistant-provider.js` have identical blob SHAs/content to that annotated source commit. The annotation is old, but the inspected runtime files are unchanged.
- Production D1 read-only query confirms migration ledger 0001–0009, including 0006–0009. The source migration directory also contains exactly 0001–0009. No SQL write, migration or export was run.
- Worker compatibility date is `2026-11-06`; observability is enabled, query-string redaction is enabled, logs/traces are enabled, and the expected D1/Workers AI/public settings binding names and types are present. Secret values were not requested or read.
- Production Availability Monitor main run [48405756451](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/48405756451) passed on main `1d62ffc6e1c98e1c76b32c656c34e6d4d961e662`. Pages routes and Gateway health/readiness/modules/published content passed.
- All three anonymous admin routes returned 302 to the configured Cloudflare Access login path. The no-consent support-ticket probe and `consent:false` analytics probe returned 400 with `consent_required`. These are expected security responses, not monitor failures.
- PR #364 added the main-push trigger and credential-free pinned checkout; exact-head and post-merge monitor workflows passed.

## Verified infrastructure snapshot — 2026-12-04

- Production Worker `mr-siavash-ai-gateway`: active version `baaa89bf-d25f-4710-996f-2f2d670b4111`, 100% traffic.
- Production D1 `mr-siavash-ai-prod`: migration ledger 0001–0009 verified by a read-only query; required content, audit, support and analytics tables are present.
- Preview D1 `mr-siavash-ai-preview`: migration ledger 0001–0009 verified by a read-only query.
- Production migration workflow [47400213462](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/47400213462) completed backup export, isolated SQLite restore rehearsal, additive migrations 0006–0009 and post-migration verification successfully.
- Production Worker release workflow [47412807427](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/47412807427) completed successfully.
- Worker observability has persisted logs and traces enabled; query-string redaction is enabled.
- The daily retention cron is configured at 03:00 UTC. Configuration does not by itself prove every scheduled invocation completed; use the protected admin retention-run history and Worker telemetry for that acceptance.

## Remaining owner-controlled items

- Authenticated human acceptance of Cloudflare Access sign-in, admin dashboard, content transitions, revision history and analytics dashboard is still required. Automated tests cover the authorization boundary but cannot substitute for the owner's authenticated workflow review.
- A custom domain cannot be attached safely until its exact hostname and DNS ownership are confirmed. The Cloudflare account readback currently exposes only the active `gshop11.ir` zone; it is a separate GShop domain and must not be repurposed for this site. Keep the existing GitHub Pages and `workers.dev` URLs until the intended domain is provided and verified.
- External alert channels (email, Telegram, webhook) are not configured. GitHub Actions failure notifications are the current alert path.

