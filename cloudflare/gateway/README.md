# Cloudflare Gateway

The production Worker and isolated preview Worker are dedicated Cloudflare services for MR_SIAVASH_AI. They are isolated from GShop and use separate production and preview D1 databases.

The active production deployment is tracked separately from source uploads; a successful version upload does not mean that version is receiving live traffic.

## Latest live audit — 2026-11-23

See [the read-only Cloudflare Gateway audit](../../docs/audits/CLOUDFLARE_GATEWAY_AUDIT_2026-11-23.md) for Production/Preview source, settings and migration evidence. This audit is not deployment approval.

## Cloudflare resources

| Environment | Worker | D1 |
| --- | --- | --- |
| Production | `mr-siavash-ai-gateway` | `mr-siavash-ai-prod` |
| Preview | `mr-siavash-ai-gateway-preview` | `mr-siavash-ai-preview` |

Never bind this project to GShop's `gahop` Worker or `gshop-db`.

## Historical production snapshot — 2026-11-10

This section records the version-12 state observed on 2026-11-10 and is superseded by the later version-14 production verification in [docs/RELEASE_STATUS.md](../../docs/RELEASE_STATUS.md), dated 2026-11-11. Recheck Cloudflare deployment metadata before any release; the historical details below are retained for audit context.

Cloudflare control-plane inspection on 2026-11-10 confirmed the then-active deployment `cb861582-86ea-4899-8cff-273062d9b36c`: Worker version 12 (`146709f7-8158-40c8-aa80-b8b0772787f1`) receives 100% of production traffic and records source commit `971a5e702876a0bc78b19c55b8b0daf358471c5b`. Production workflow run `42801780384` completed successfully. Its post-deployment smoke verified readiness, module propagation, privacy/consent behavior, trusted and untrusted CORS, and a real Workers AI response with `mode: ai_grounded` and non-empty sources. The previous rollback version remains available as a recovery target.

The deployed version contains:
- `GET /v1/health/live` and `GET /v1/health/ready`.
- `POST /v1/assistant/chat`. With the production Workers AI binding and verified site context, this returns a grounded model response; provider failures safely fall back to verified knowledge.
- `POST /v1/support/tickets`.
- `GET /v1/support/tickets/:code` and `POST /v1/support/tickets/:code/messages`, protected by a one-time bearer token.
- `GET /admin` and administrator support list/detail/reply/status routes under `/v1/admin/support/tickets`.

The deployed bundle contains `GET /v1/modules` and the scheduled retention handler. New ticket intake is gated server-side by explicit privacy acknowledgement and a valid 30–365-day retention configuration; the website follows the Worker's readiness/consent response. Existing ticket tracking remains available when D1 is healthy. The UI gate is not the security boundary.

The production Access application is configured for `/admin` and `/v1/admin/*` with a single-administrator allow policy. The Worker also validates the Access JWT signature, issuer, audience, expiry and administrator allowlist. Production One-time PIN sign-in was owner-confirmed on 2026-11-10; end-to-end administrator ticket workflow acceptance remains a separate manual test.

Production D1 already contains support records. Their contents were not inspected or exported. Do not reset the database, reapply migrations 0001–0003, or run destructive cleanup without explicit approval.

Production has the `AI` Workers AI binding, `SUPPORT_RETENTION_DAYS=90`, and the daily `0 3 * * *` UTC cleanup schedule. The schedule is configured; verify the first scheduled execution through operational telemetry rather than assuming it has already run. Query-string redaction is enabled and persistent invocation logs/traces remain enabled. The deployed version includes the complete module graph (`index.js` and `assistant-provider.js`) from the reviewed `main` commit. The UI and API continue to enforce explicit consent and retention readiness for new ticket intake.

## Preview state

The preview Worker uses only the dedicated preview D1 database; migrations 0001–0003 are recorded there. On 2026-11-09, Worker version 6 (`2b737abb-0303-41cc-b96d-2b02bdb1dea8`) was uploaded from `main` commit `92ef4c4fb646cd7c9045de5aacffa6d161f84a2d` and activated at 100% traffic under deployment `29a0269b-3fd8-4211-b1db-fd59e697db5d`. A fresh control-plane readback on 2026-11-10 confirms Preview Worker traffic is at 100% on version 6 under latest deployment `66ccb720-01cb-43e0-9b14-6d1500fa2581`. Its bindings include the isolated preview D1 database, the exact website origin, `AI` (Workers AI), `SUPPORT_RETENTION_DAYS=90`, and the dedicated Cloudflare Access team domain, application audience, and administrator allowlist. A separate Access application (`3c1f14e3-c6ac-4dc9-9575-859a71694a24`) protects both `/admin` and `/v1/admin/*` using the existing single-administrator reusable policy and an 8-hour session. The daily `0 3 * * *` UTC schedule remains configured. Preview AI binding presence is verified; successful model-inference behavior still requires an authenticated runtime smoke test. No service token was added. Version 5 (`2376809c-6fbb-46e2-8d27-a7df5f104926`) is the immediate rollback target. Runtime smoke verification against version 5 passed before the Access rollout. After version 6 was activated, anonymous admin requests were additionally checked at the Access edge and must remain blocked; the post-rollout smoke run is tracked in GitHub Actions. Cryptographic unit tests now cover signed JWT acceptance, issuer, audience, expiry, not-before, administrator allowlist, signature tampering, and fail-closed behavior when the signing-key endpoint is unavailable. The separate production read-only runtime smoke also passed without changing the production deployment. The earlier version 4 attempt was rolled back after failed verification.

## Administrator dashboard and audit (merged to main)

The merged Phase A4 source provides an Access-protected support console at `/admin` and two authenticated read-only APIs:

- `GET /v1/admin/dashboard` — aggregate ticket counts by status, total messages, active rate-limit buckets, audit-event total, configured retention days and last completed retention time. It does not return ticket bodies, contact details, bearer tokens, raw logs or secrets.
- `GET /v1/admin/audit-events?limit=30&cursor=...` — append-only administrator events, ordered newest first. The page size is 1–50 (default 30); the optional keyset cursor is returned as `next_cursor` and should be round-tripped unchanged. The feed returns event IDs, actor, action, target, outcome, a bounded summary and timestamp only.

The edge Access application protects `/admin` and `/v1/admin/*`. The Worker independently verifies the Access JWT signature, issuer, audience, expiry and configured administrator allowlist; a UI-only check is not an authorization boundary. Successful support replies and status changes write their audit event in the same D1 batch as the underlying mutation.

Migration `0007_admin_audit_events.sql` creates the constrained audit table, ordering index and database triggers that reject UPDATE and DELETE. It is additive. Apply and verify it in an isolated Preview database before any Worker source that requires the table is deployed. The readiness check fails closed if the audit table is missing. This repository change does not itself apply the migration or deploy a Worker; Preview acceptance and all production release actions remain separately gated.

## Assistant provider adapter

The Gateway source now contains a normalized Cloudflare Workers AI adapter at `src/assistant-provider.js`. It validates the message envelope, bounds output tokens, normalizes supported text/usage shapes, and converts provider failures into typed categories. The request path remains knowledge-grounded: model inference is attempted only when verified site context exists, and provider failure returns the existing knowledge fallback without exposing upstream error text.

The adapter performs one attempt with no automatic retry. It caps output at 512 completion tokens, uses the current `max_completion_tokens` input, and disables GLM-4.7-Flash reasoning for short support answers. It passes `rejectIfBusy: true` in the third `AI.run()` argument so capacity pressure is rejected instead of waiting in a provider queue; the Gateway classifies the capacity error and returns the verified knowledge fallback. The current `main` source includes a separate `stream()` adapter method and SSE route while retaining the JSON endpoint. The Worker route enforces a bounded stream lifetime and output size, forwards cancellation to the readable stream, and keeps the same verified-knowledge and rate-limit gates. Source merge is not evidence of Production activation; verify the active Worker version and run Preview acceptance before any release. Workers AI usage can consume account quota or incur usage charges, so keep model usage bounded and observable.

## Current source API

| Route | Method | Purpose |
| --- | --- | --- |
| `/v1/health/live` | GET | Process liveness |
| `/v1/health/ready` | GET | D1 readiness |
| `/v1/modules` | GET | Public module catalog with bounded filtering and pagination |
| `/v1/content` | GET | Rate-limited published-content catalog; draft/review/approved/archived records are excluded |
| `/v1/content/:slug` | GET | Public read of one published content item |
| `/v1/assistant/chat` | POST | Grounded assistant; Workers AI when configured, verified knowledge fallback when unavailable |
| `/v1/assistant/chat/stream` | POST | Bounded grounded SSE assistant in current `main` source; JSON compatibility route retained. Production activation requires separate release verification |
| `/v1/analytics/events` | POST | Consent-gated fixed-dimension anonymous daily aggregate; stores no identity or free-text fields |
| `/v1/support/tickets` | POST | Create ticket and return one-time bearer token |
| `/v1/support/tickets/:code` | GET | Read ticket with bearer token |
| `/v1/support/tickets/:code/messages` | POST | Add user reply with bearer token |
| `/admin` | GET | Access-protected administrator console |
| `/v1/admin/support/tickets` | GET | Access-protected ticket inbox |
| `/v1/admin/support/tickets/:id` | GET | Access-protected ticket detail |
| `/v1/admin/support/tickets/:id/messages` | POST | Access-protected administrator reply |
| `/v1/admin/support/tickets/:id/status` | PATCH | Access-protected status update |
| `/v1/admin/content` | GET, POST | Access-protected editorial queue and draft creation |
| `/v1/admin/content/:id` | GET, PATCH | Access-protected revisioned edits and explicit review/publish transitions |
| `/v1/admin/content/:id/revisions` | GET | Access-protected immutable content snapshots |
| `/v1/admin/content-audit` | GET | Access-protected metadata-only editorial audit history |
| `/v1/admin/analytics/daily` | GET | Access-protected daily aggregate report, bounded to 1–90 days; no user/device identity dimensions |
| `/v1/admin/fraso/status` | GET | Access-protected Fraso bridge configuration status; never returns secret material |
| `/v1/admin/fraso/drafts` | POST | Access-protected request to create a pending EL_AI draft; Telegram owner confirmation remains mandatory |
| `/v1/admin/fraso/drafts/:id` | GET | Access-protected status for one Fraso draft; no list, delete or publish operation |

## Privacy-safe aggregate analytics (A12 candidate)

The A12 source candidate adds explicit opt-in, identifier-free page-view aggregation:

- Analytics consent is off by default. The privacy page stores only the user's granted/denied choice in that browser.
- After opt-in, the shared site script sends only a fixed `page_view` event and a route key from a compile-time allowlist. The request omits credentials and has no query string, referrer, user-agent, free text, user ID, device ID, or session ID.
- Gateway validates the consent flag, exact payload keys, event/route enums and 2 KiB body limit. The existing short-lived rate limiter uses a separate hashed IP-derived bucket; raw IP is not stored in the analytics aggregate table.
- D1 stores one row per date/event/route and increments a bounded counter. No per-event row, user profile, or CRM identity record is created.
- The scheduled cleanup removes daily aggregates older than 90 days.
- `/v1/admin/analytics/daily` is Access-protected and returns only aggregate counts over a 1–90 day window.

Only `page_view` is currently emitted by the browser integration. Other event enum values are reserved in the API contract but are not claimed as instrumented yet. This is aggregate product analytics, not an identifiable CRM. The source branch adds migration 0009; it does not apply the migration to Preview or Production D1 or deploy the Worker. A12 remains a candidate until the exact PR CI and separate Preview acceptance pass.
## Editorial content publishing

The candidate A5 server-side editorial API is defined by migration `0008_content_publishing.sql`.

- Public reads are restricted in SQL to `status='published'`; list results omit body text and detail requests return only published slugs.
- Draft creation is Access-protected and always starts in `draft`.
- Allowed workflow is `draft → review → approved → published → archived`, with controlled return transitions for rework.
- Publishing requires approval and an explicit `confirm_publish=true`. Editing an already published item also requires explicit confirmation.
- Updates require `expected_version` and use optimistic concurrency to reject stale edits.
- Each create/update/status transition is stored with an immutable revision snapshot and metadata-only audit event in one D1 batch. Revision and audit tables reject UPDATE/DELETE.
- Content bodies are plain text returned as JSON. Frontends must render them as text or apply a reviewed, safe Markdown renderer; never inject untrusted body content with `innerHTML`.
- Canonical URLs are limited to HTTPS origins configured in `ALLOWED_ORIGINS`. No social OAuth/publishing adapters or background posting are implemented by this API.

Migration 0008 and its tables are required by readiness and the read-only Production preflight. The migration file in a feature branch is not proof that Preview or Production D1 has applied it. Run the manual Preview workflow and read back the ledger/tables before considering any Worker release.

## Access-protected Fraso owner bridge

The owner console exposes a deliberately narrow server-side path to the existing EL_AI Fraso draft bridge:

- The browser talks only to same-origin /v1/admin/fraso/* routes. Cloudflare Access JWT validation, the existing ADMIN_EMAILS allowlist, and the dedicated FRASO_ADMIN_EMAILS owner allowlist are required for every request.
- The Gateway calls the fixed EL_AI Worker URL from server-side code. It accepts no caller-supplied upstream URL, does not enable CORS for these owner actions, rejects redirects, bounds the request body and uses an 8-second upstream timeout.
- Configure the plain-text Gateway Worker variable FRASO_ADMIN_EMAILS with the exact owner email(s) allowed to use Fraso. This is a separate least-privilege allowlist, in addition to ADMIN_EMAILS.
- Configure the Gateway Worker secret ELAI_FRASO_BRIDGE_SECRET with the same random value as EL_AI's CHATGPT_BRIDGE_SECRET. Both values must be at least 48 characters. They are separate Worker secrets; never put either value in Git, a GitHub Pages asset, HTML, browser JavaScript, query strings, or logs.
- Missing configuration fails closed. The Gateway supports only create-draft and read-status calls; it cannot publish, approve, delete, enumerate drafts, call HUB routes, or execute arbitrary tools.
- EL_AI sends the preview to the private Telegram owner chat. Publication still requires the owner's existing Telegram confirmation. The Gateway never receives a channel-publishing operation.
- Creation is limited to five requests per minute. Structured Worker log events record request IDs, outcomes and draft IDs only; post text and bridge credentials are never logged. If a request times out or the result is uncertain, check the private Telegram chat before retrying to avoid creating a second draft.
- The public site contains only a link to the Access-protected owner console. The public UAI interface and all public content APIs remain read-only.

This source change does not configure either Worker secret and does not activate the bridge in Production. Enablement requires the same secret to be added separately to both Workers through the authorized Cloudflare secret-management path. The status route intentionally reports the bridge as unconfigured until the Gateway secret exists.

## Privacy and retention

The Worker source contains a scheduled cleanup handler. It deletes support tickets after the configured number of days without an update; the D1 foreign-key cascade deletes linked messages. It also deletes expired idempotency records and rate-limit buckets. Allowed retention periods are 30–365 days. Each successful run emits a structured Workers log event, `support_retention_cleanup_completed`, containing only the scheduled timestamp, retention period, and aggregate deletion counts. It does not log ticket IDs, message bodies, bearer tokens, or contact data. A configured schedule is not proof of a successful run; verify the event and invocation outcome in telemetry.

Preview and Production each use separate 90-day retention configurations and their own daily schedules. Production's owner-selected 90-day policy is active with the daily `0 3 * * *` UTC cron. The schedule is configured, but the first scheduled execution still requires operational verification. Production D1 contains existing support records; do not change the selected period or run manual destructive cleanup without the repository owner's approval.

Ticket creation requires an explicit privacy acknowledgement and an active 30–365-day retention setting. The public interface enables new intake only after the Worker confirms both. Existing-ticket tracking remains available when D1 is healthy. Ticket tokens are returned once and stored only as SHA-256 hashes; the browser sends them in the Authorization header and never puts them in URLs, logs, localStorage or analytics. Do not collect passwords, payment data, API keys or authentication codes.

## Production release boundary

`.github/workflows/gateway-production.yml` is manual-only. Its `deploy` input defaults to false; the default path performs read-only validation of the production D1 binding, migration ledger (0001–0008), required D1 tables (`support_message_idempotency`, `admin_audit_events`, `content_entries`, `content_revisions`, `admin_content_audit_events`) and Access configuration before any optional deployment step. A real deployment requires an explicit manual dispatch with `deploy=true`, a configured `cloudflare-production` GitHub environment, and its narrowly scoped `CLOUDFLARE_API_TOKEN` secret.

The release client uploads a version through the Cloudflare Workers Versions API, creates a separate 100% deployment, applies only explicitly selected retention/AI settings, runs readiness/module/privacy/CORS and grounded AI smoke checks, verifies observability privacy settings, and restores the previous traffic split and schedules if post-deploy verification fails. Workers AI and support retention remain explicit inputs because they affect account usage and data lifecycle. The production release remains manual-only and must use the exact reviewed `main` commit. The uploader must include both `index.js` and its imported `assistant-provider.js` module.

See [PRODUCTION_RELEASE.md](./PRODUCTION_RELEASE.md) and [PREVIEW_RELEASE.md](./PREVIEW_RELEASE.md).

## Local checks

```bash
node --check cloudflare/gateway/src/index.js
node --test cloudflare/gateway/tests/*.test.mjs scripts/deploy-production-worker.test.mjs
ruby scripts/validate-openapi.rb
python scripts/test-d1-migrations.py
```
