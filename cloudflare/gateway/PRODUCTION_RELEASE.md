# Production Worker release

This release path is deliberately separate from GitHub Pages and the isolated preview pipeline.

## Current Production release gate — 2026-12-12

- Direct Cloudflare API read-back on 2026-12-12 15:34 UTC confirmed Production Worker `mr-siavash-ai-gateway` active version **v15** (`baaa89bf-d25f-4710-996f-2f2d670b4111`), deployment `90387cec-a350-40a5-9ed2-80a5e5c53d2e`, serving **100%** of Production traffic. Query-string redaction and observability were enabled.
- The active version's source annotation is `380aeeb3e61e65e172d178bf254669c95a805ab0`. Current `main` has a different Gateway `src/index.js`, and `hub-relay.js` plus migration `0010_public_hub_query_relay.sql` are absent at that annotation. The public HUB relay is not established as deployed in Production.
- A direct read-only D1 query at 2026-12-12 15:34 UTC returned migrations **0001–0009** only; Cloudflare reported `changed_db=false` and `rows_written=0`. No application records were queried. Current source includes migration **0010** and the Production release preflight requires migrations **0001–0010** plus all twelve required feature/relay tables. Production release remains blocked until migration 0010 is safely applied and verified.
- The migration workflow must treat 0001–0009 as the existing baseline and migrate only 0010. The audit has identified and staged a fix for the former 0001–0005 / 0006–0009 rehearsal assumptions in [PR #374](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/374); do not dispatch the Production migration workflow until it merges and its CI passes.
- Production D1 contains existing support and workspace records. Never publish its SQL export or row data. The manual migration workflow performs an ephemeral backup/restore rehearsal only; applying 0010 still requires the separate `apply_migrations=true` input and the configured protected `cloudflare-production` environment reviewer. A migration does not deploy Worker traffic.



## Production D1 backup rehearsal and additive migration workflow

The new manual-only workflow is `.github/workflows/gateway-production-migrations.yml`. It runs from `main` inside the protected `cloudflare-production` GitHub environment and uses the existing narrowly scoped `CLOUDFLARE_API_TOKEN` secret.

Before applying anything, it captures the current Worker traffic split, Cron schedule, and a D1 Time Travel bookmark; exports the Production D1 database to the ephemeral runner; restores that SQL into an isolated in-memory SQLite database; verifies the existing 0001–0009 migration ledger and integrity; applies migration 0010 to the clone only if it is not already recorded; and fingerprints all pre-existing user tables to prove their records did not change. The synthetic version of this rehearsal is also run in repository CI.

Only when dispatched with `apply_migrations=true` does the workflow run Wrangler against the pinned Production D1 database; Wrangler applies only migration 0010 when it is not already recorded. The follow-up preflight verifies migrations 0001–0010 and all twelve required tables, and confirms the Production Worker version allocation and Cron schedules did not change. It never uploads or deploys a Worker, changes secrets or Access settings, edits DNS, or publishes the exported SQL as an artifact. The temporary export is removed from the runner at the end of the backup/rehearsal step.

The SQL export contains private Production data while it is being rehearsed. The runner is therefore ephemeral, logs are limited to aggregate verification results, and the SQL dump must never be attached to a workflow artifact or copied into a public repository. The Time Travel bookmark is a recovery point, not a substitute for the exported SQL rehearsal.


## Safety model

- The workflow is manual-only: `.github/workflows/gateway-production.yml`.
- Its `deploy` input defaults to `false`. With that default, it only reads and validates production Worker settings; it uploads no version and changes no traffic or schedules.
- A production deployment requires a manual dispatch with `deploy=true` from the repository's `main` branch. The workflow rejects deployment dispatches from any other ref, and the release script requires the exact 40-character `GITHUB_SHA` before making any Cloudflare API request.
- Configure the GitHub environment `cloudflare-production` with a required reviewer before using the deployment option.
- The workflow pins the target Worker name and validates the existing `DB` binding against the dedicated production D1 ID. It refuses a GShop or unknown database.
- The read-only D1 preflight requires every migration from 0001 through 0010 and all twelve required tables used by support idempotency, administrator audit, content publishing, privacy-safe aggregate analytics and the public HUB relay. It must pass before any Worker upload, even when deployment is requested.
- Existing Access bindings, allowlisted origin, compatibility settings, and hidden secret binding types are preserved. It refuses to release if the Access audience, team domain, or administrator allowlist is missing.
- The Worker release workflow never applies D1 migrations automatically. Production schema migration remains a separate, reviewed operation.
- Production D1's existing schema was reconciled against migrations 0001–0003 on 2026-11-20. Because no migration ledger existed, a standard `d1_migrations` ledger was created from the verified existing schema. The timestamps for entries 1–3 are reconciliation timestamps, not original migration dates.
- Migrations 0004 and 0005 were then applied to Production D1 on 2026-11-20. They add retention-run telemetry and ticket-status history with indexes/triggers; 0005 created two baseline events for the two pre-existing open tickets. No ticket/message rows were deleted or edited.
- A D1 Time Travel bookmark was captured immediately before the Production schema writes. It is a point-in-time recovery reference, not an independent exported backup. No restore was performed.
- The upload uses the Cloudflare Workers Versions API and a separate deployment operation. After deployment, route, D1 readiness, support validation, and CORS smoke checks run. If a check fails, the workflow restores the previous 100% Worker version and the prior Cron schedule.
- The dispatch input for Workers AI defaults to false as a fail-safe. The latest recorded Production version v15 has the AI binding active. A deployment that would remove active Workers AI is rejected unless `allow_feature_removal=true`; for an ordinary code release, set `enable_workers_ai=true` so the binding and grounded smoke request are preserved.

## Required GitHub configuration

Create the GitHub Actions environment `cloudflare-production` and add:

- Secret `CLOUDFLARE_API_TOKEN`: narrowly scoped to this Cloudflare account with Workers Scripts read/edit permissions.

The account ID and dedicated D1 ID are non-secret identifiers pinned in the workflow. The script reads and preserves the current Access configuration from Cloudflare rather than asking for those values as new secrets. Configure required reviewers on the environment; the repository branch-protection setting is a separate owner-controlled task.

## Current Production retention and preservation

The Worker scheduled handler removes support tickets after the configured inactivity period, which also removes their messages through the D1 foreign-key cascade. It also removes expired idempotency records and rate-limit buckets. Production currently has the owner-selected 90-day period and daily `0 3 * * *` UTC schedule. The first post-version-14 completion event was recorded on 2026-11-12. The 2026-11-13 scheduled invocation was later confirmed by a read-only telemetry query on 2026-11-14: `support_retention_cleanup_completed` was emitted at 03:00:23.971 UTC with aggregate counts of 0 support tickets, 0 idempotency records, and 0 rate-limit buckets. The earlier no-match was a query/filter mismatch, not evidence of a failed cleanup; Issue #169 was closed after reconciliation. See [docs/RELEASE_STATUS.md](../../docs/RELEASE_STATUS.md) for the full dated evidence.

The `enable_support_retention` dispatch input defaults to false for safety. The release script detects active-feature removal and rejects a deployment that would remove the existing retention binding/schedule unless `allow_feature_removal=true`. For an ordinary release, set `enable_support_retention=true` and `retention_days=90` to preserve the current policy; keep `allow_feature_removal=false`. Do not change the selected period or approve feature removal without explicit owner authorization and a reviewed data-impact decision.

## Manual release procedure

1. After the migration workflow correction has merged and passed CI, run **Cloudflare Gateway Production D1 Migrations** from `main` with `apply_migrations=false` first. Confirm the backup/restore rehearsal accepts the existing 0001–0009 ledger and validates migration 0010 in the isolated clone. This first run performs no D1 migration.
2. Review the backup/rehearsal result and confirm the Worker version allocation and Cron schedule were unchanged.
3. Confirm the `cloudflare-production` environment reviewer approved the run and its `CLOUDFLARE_API_TOKEN` secret was available.
4. Only after explicit owner authorization, dispatch the migration workflow again with `apply_migrations=true`; it applies migration 0010 only when absent and verifies the 0001–0010 ledger plus twelve tables. This is a D1 write and is not part of this audit.
5. Run **Cloudflare Gateway Production Release** from `main` with `deploy=false` first. The read-only preflight must pass and validate the current Worker bindings. This does not deploy the Worker.
6. After reviewing the validation result and exact candidate SHA, obtain explicit owner authorization before dispatching again from `main` with `deploy=true`.
7. For a routine release, set `enable_workers_ai=true` to preserve the active Workers AI binding and run one grounded smoke inference using `@cf/zai-org/glm-4.7-flash`.
8. For a routine release, set `enable_support_retention=true` and `retention_days=90` to preserve the active 90-day policy and daily schedule. Keep `allow_feature_removal=false`.
9. Confirm the workflow's post-deployment readiness, support-consent, grounded AI and CORS smoke checks. Inspect Cloudflare logs; if a check fails, the workflow restores the previous Worker version and schedules.

A successful preview is necessary but does not replace production approval. The production workflow must never be triggered automatically by a push or Pages deployment.
