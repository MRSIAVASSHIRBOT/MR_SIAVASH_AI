# Production Worker release

This release path is deliberately separate from GitHub Pages and the isolated preview pipeline.

## Latest Production release gate — 2026-12-03 (read-only audit)

- Active Production Worker `mr-siavash-ai-gateway`: version **v14**, 100% traffic, last deployed 2026-11-11. Its active version annotation identifies source commit `1616545a2e204cb378e2c824299412ca20ef598b`. GitHub compares current `main` (`8b0abb114b62ba55394e3a6833510dd2257eb153`) as **211 commits ahead / 0 behind** this deployed source.
- Production Worker query-string redaction is enabled; traces are enabled with 10% head sampling and persistent invocation logs are enabled.
- The live Production D1 ledger contains only migrations **0001–0005**. Migrations **0006–0009** are not recorded as applied.
- The fresh database catalog does not contain the six feature tables required by migrations 0006–0009: `support_message_idempotency`, `admin_audit_events`, `content_entries`, `content_revisions`, `admin_content_audit_events`, and `privacy_safe_analytics_daily`.
- The current source-branch read-only preflight in `scripts/verify-production-migrations.mjs` requires migrations **0001–0009** and all six feature tables. It runs before optional deployment and fails closed when any prerequisite is missing.
- Consequently, Production release remains blocked at the D1 preflight. The isolated SQLite migration CI test is not proof of the remote Production ledger. Do not bypass the preflight or set `deploy=true` before additive migrations, backup/restore rehearsal, independent preflight and explicit owner approval are complete.


## Safety model

- The workflow is manual-only: `.github/workflows/gateway-production.yml`.
- Its `deploy` input defaults to `false`. With that default, it only reads and validates production Worker settings; it uploads no version and changes no traffic or schedules.
- A production deployment requires a manual dispatch with `deploy=true` from the repository's `main` branch. The workflow rejects deployment dispatches from any other ref, and the release script requires the exact 40-character `GITHUB_SHA` before making any Cloudflare API request.
- Configure the GitHub environment `cloudflare-production` with a required reviewer before using the deployment option.
- The workflow pins the target Worker name and validates the existing `DB` binding against the dedicated production D1 ID. It refuses a GShop or unknown database.
- The read-only D1 preflight in this source candidate requires every migration from 0001 through 0009 and the six tables used by support idempotency, administrator audit, content publishing and privacy-safe aggregate analytics. It must pass before any Worker upload, even when deployment is requested.
- Existing Access bindings, allowlisted origin, compatibility settings, and hidden secret binding types are preserved. It refuses to release if the Access audience, team domain, or administrator allowlist is missing.
- The Worker release workflow never applies D1 migrations automatically. Production schema migration remains a separate, reviewed operation.
- Production D1's existing schema was reconciled against migrations 0001–0003 on 2026-11-20. Because no migration ledger existed, a standard `d1_migrations` ledger was created from the verified existing schema. The timestamps for entries 1–3 are reconciliation timestamps, not original migration dates.
- Migrations 0004 and 0005 were then applied to Production D1 on 2026-11-20. They add retention-run telemetry and ticket-status history with indexes/triggers; 0005 created two baseline events for the two pre-existing open tickets. No ticket/message rows were deleted or edited.
- A D1 Time Travel bookmark was captured immediately before the Production schema writes. It is a point-in-time recovery reference, not an independent exported backup. No restore was performed.
- The upload uses the Cloudflare Workers Versions API and a separate deployment operation. After deployment, route, D1 readiness, support validation, and CORS smoke checks run. If a check fails, the workflow restores the previous 100% Worker version and the prior Cron schedule.
- The dispatch input for Workers AI defaults to false as a fail-safe. Production version 14 already has the AI binding active. A deployment that would remove active Workers AI is rejected unless `allow_feature_removal=true`; for an ordinary code release, set `enable_workers_ai=true` so the binding and grounded smoke request are preserved.

## Required GitHub configuration

Create the GitHub Actions environment `cloudflare-production` and add:

- Secret `CLOUDFLARE_API_TOKEN`: narrowly scoped to this Cloudflare account with Workers Scripts read/edit permissions.

The account ID and dedicated D1 ID are non-secret identifiers pinned in the workflow. The script reads and preserves the current Access configuration from Cloudflare rather than asking for those values as new secrets. Configure required reviewers on the environment; the repository branch-protection setting is a separate owner-controlled task.

## Current Production retention and preservation

The Worker scheduled handler removes support tickets after the configured inactivity period, which also removes their messages through the D1 foreign-key cascade. It also removes expired idempotency records and rate-limit buckets. Production currently has the owner-selected 90-day period and daily `0 3 * * *` UTC schedule. The first post-version-14 completion event was recorded on 2026-11-12. The 2026-11-13 scheduled invocation was later confirmed by a read-only telemetry query on 2026-11-14: `support_retention_cleanup_completed` was emitted at 03:00:23.971 UTC with aggregate counts of 0 support tickets, 0 idempotency records, and 0 rate-limit buckets. The earlier no-match was a query/filter mismatch, not evidence of a failed cleanup; Issue #169 was closed after reconciliation. See [docs/RELEASE_STATUS.md](../../docs/RELEASE_STATUS.md) for the full dated evidence.

The `enable_support_retention` dispatch input defaults to false for safety. The release script detects active-feature removal and rejects a deployment that would remove the existing retention binding/schedule unless `allow_feature_removal=true`. For an ordinary release, set `enable_support_retention=true` and `retention_days=90` to preserve the current policy; keep `allow_feature_removal=false`. Do not change the selected period or approve feature removal without explicit owner authorization and a reviewed data-impact decision.

## Manual release procedure

1. Confirm the Production D1 ledger records migrations 0001–0009 and all six required feature tables are present. The current live audit finds only 0001–0005, so this gate is presently blocked. Review and separately authorize the additive migrations; this Worker workflow does not apply them. See [docs/RELEASE_STATUS.md](../../docs/RELEASE_STATUS.md).
2. Complete and record a backup/restore rehearsal and rollback review before any Production D1 migration or Worker deployment.
3. Confirm the production environment secret is configured and required reviewers are enabled.
4. After the D1 prerequisites and backup/restore gate have been completed, run **Cloudflare Gateway Production Release** from `main` with `deploy=false` first. This repeats the read-only migration/table preflight and validates the current Worker bindings; it must pass before a deployment is considered.
5. After reviewing the validation result and the exact candidate SHA, dispatch again from `main` with `deploy=true`.
6. For a routine release, set `enable_workers_ai=true` to preserve the active Workers AI binding and run one grounded smoke inference using `@cf/zai-org/glm-4.7-flash`.
7. For a routine release, set `enable_support_retention=true` and `retention_days=90` to preserve the active 90-day policy and daily schedule. Keep `allow_feature_removal=false`.
8. Confirm the workflow's post-deployment readiness, support-consent, grounded AI and CORS smoke checks. Inspect Cloudflare logs; if a check fails, the workflow restores the previous Worker version and schedules.

A successful preview is necessary but does not replace production approval. The production workflow must never be triggered automatically by a push or Pages deployment.
