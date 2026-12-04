# Production Availability Monitoring

## Architecture

The public website is a static GitHub Pages deployment. Its API is a separate Cloudflare Worker at `https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev`. Do not infer API routes from the Pages origin: paths such as `/api/health` and `/admin.html` are not Gateway routes. The administrator console is served by the Worker at `/admin` and is protected by Cloudflare Access plus Worker-side JWT verification.

## Automated monitor

`.github/workflows/production-monitor.yml` runs every 15 minutes and supports manual dispatch. It checks:
- Persian homepage metadata and the primary published static routes.
- Gateway liveness and readiness, including the D1 readiness dependency.
- Module directory and published-only content list contract (no draft rows and no body in list responses).
- Anonymous denial for the administrator console, dashboard and analytics API.
- Support ticket consent and analytics consent gates without creating records.
- Any failure exits non-zero and raises a GitHub Actions workflow failure notification. No third-party webhook or external alert destination is configured.

The monitor intentionally does not send an AI inference request, create a support ticket, publish content, read private records, or mutate infrastructure. AI inference is checked by the protected release workflow when the Workers AI smoke option is explicitly enabled.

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

