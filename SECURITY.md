# Security Policy

## Scope

The deployed Production Worker serves health/readiness, public module metadata, a grounded Workers AI assistant, support-ticket routes, and Access-protected administrator routes.

The public website is a static GitHub Pages application. The production Worker, `mr-siavash-ai-gateway`, is deployed on its `workers.dev` hostname. A separate Preview Worker, `mr-siavash-ai-gateway-preview`, uses an isolated D1 database. The latest recorded read-only Cloudflare control-plane and D1 checkpoint is [the 2026-11-23 audit](docs/audits/CLOUDFLARE_GATEWAY_AUDIT_2026-11-23.md) (2026-11-23 15:48 UTC). It recorded Production v14 at 100% traffic with source annotation `1616545a2e204cb378e2c824299412ca20ef598b`, and Preview v10 at 100% traffic with no repository source annotation. These are dated observations, not a current live readback; recheck Worker version, traffic, source provenance, settings, and D1 ledgers before any release.

The 2026-11-10 Production release run `42801780384` passed a grounded-assistant smoke request returning `mode: ai_grounded` with non-empty sources; this is historical release evidence, not proof that current `main` is deployed. The 2026-11-23 audit recorded separate Production and Preview Workers and D1 databases. Preview remains an isolated environment with its own D1 and Access/AI configuration.

The public UI gates new ticket intake on explicit privacy acknowledgement and the Worker's retention-readiness response; ticket tracking requires the one-time bearer token. Production D1 contains support records; their contents were not inspected or exported. Do not reset the database, reapply migrations 0001–0003, or change the owner-selected retention period without approval.

## Administrator access boundary

A Cloudflare Access self-hosted application is configured for:
- `/admin`
- `/v1/admin/*`

The application has a single-administrator email allow policy. Its audience matches the Worker's configured Access audience; the Worker's Access team-domain, audience and administrator allowlist bindings are present. The application uses an eight-hour session, path-scoped cookies and HttpOnly cookies.

The Worker independently validates Access JWT signature, issuer, audience, expiry and the administrator email allowlist. Keep this server-side validation. Production One-time PIN sign-in was owner-confirmed on 2026-11-10; end-to-end administrator ticket workflow acceptance remains a separate test.

## Gateway privacy and telemetry

Support ticket text and optional contact email are stored in D1. Ticket credentials are returned once and stored only as SHA-256 hashes. Ticket credentials are sent in the Authorization header, not URLs. Assistant prompts and ticket messages are request-body data; do not put them in query strings, logs or analytics.

The 2026-11-23 readback recorded query-string redaction enabled in Production but disabled in Preview; traces were enabled with 10% head sampling in Production and disabled in Preview; logs and persistent invocation logs were enabled in both. Preview query-string redaction is a privacy gap and must be corrected through the reviewed Preview release path, then verified by a fresh control-plane readback. These are historical settings and may have changed since the audit. Query-string redaction does not redact request bodies, headers, D1 records or other telemetry fields.

The source includes a scheduled cleanup handler for inactive support tickets, expired idempotency records and rate-limit buckets. The 2026-11-23 audit recorded separate 90-day inactivity settings and daily `0 3 * * *` schedules in Production and Preview; it did not establish a fresh execution result for this checkpoint. Verify schedule configuration and execution telemetry before relying on cleanup. The owner-selected 90-day period must not be changed, and no manual destructive cleanup should run without approval.

The same read-only audit found only migrations `0001`–`0005` in both live D1 migration ledgers; migrations `0006`, `0007` and `0008` were absent even though current source and isolated CI include them. Source presence and successful isolated migration tests do not prove that either live database has been migrated. Preview and Production migration operations remain separately release-gated; Production requires explicit owner approval after the Preview, backup/restore and read-only preflight gates.

## Production release boundary

The production release workflow is manual-only and defaults to read-only configuration validation. A production traffic change requires `deploy=true`, a configured `cloudflare-production` GitHub environment and a scoped Cloudflare API token. Workers AI and support retention remain separate explicit inputs. The release client validates the production D1 identifier and Access bindings, preserves hidden secret binding types, performs readiness/module/privacy/CORS and grounded AI smoke checks, verifies observability settings, and restores the previous traffic split/schedules if post-deploy checks fail.

## Reporting

Do not publish credentials, private user data, exploit details against third-party systems, or sensitive reproduction material in public issues. Use GitHub's private vulnerability reporting feature for security-sensitive reports when it is enabled for this repository.

## Client-side boundaries

- Never commit API keys, access tokens, passwords, cookies, private keys, or personal secrets.
- Browser storage is not a secure vault. Do not store authentication secrets or sensitive personal data in localStorage.
- The current browser application stores workspace tasks, favorite module IDs and Academy course progress locally in the browser profile. These values are not cloud-synchronized.
- Treat imported JSON files and all user-provided content as untrusted.
- Future server-side features must enforce authentication and authorization on the server, not only in the interface.
- Security learning modules are intended for defensive education and explicitly authorized lab environments.
- The service worker caches static same-origin application files and does not intercept non-GET requests or remote API traffic.

## CI supply-chain controls

- Third-party GitHub Actions in deployment workflows are pinned to full commit SHAs.
- Dependabot checks GitHub Actions references weekly so pinned revisions can be reviewed and updated deliberately.
- Workflow permissions remain scoped to read-only repository access for quality checks; Pages write and OIDC permissions are limited to the deployment job.
- Protect `main` with pull-request and current-head CI requirements, prohibit force pushes and branch deletion, and document a narrowly scoped sole-maintainer-safe bypass. The latest branch metadata read on 2026-11-26 reports `main.protected: false`. The 2026-11-23 audit recorded an empty repository-rulesets list; the detailed branch-protection endpoint returned HTTP 403 to the connected integration, so individual required-check settings could not be inspected. The connected GitHub integration does not expose the required branch-protection/ruleset write operation; an owner/admin must configure and then independently verify current-head PR/check enforcement. Do not treat green CI as branch protection.
