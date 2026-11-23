# Cloudflare Gateway live audit — 2026-11-23

This audit is based on read-only Cloudflare control-plane inspection and read-only D1 metadata queries. No Worker version was uploaded, no traffic split was changed, no secret was read, and no D1 write or migration was run.

## 1. Live resources and separation

The account contains dedicated resources for:

| Environment | Worker | D1 database | Active version |
|---|---|---|---|
| Production | `mr-siavash-ai-gateway` | `mr-siavash-ai-prod` | v14, 100% traffic |
| Preview | `mr-siavash-ai-gateway-preview` | `mr-siavash-ai-preview` | v10, 100% traffic |

The account also contains the unrelated `gahop` Worker and `gshop-db`. They are not used by this project and must remain untouched. The Gateway Workers have no GShop route or D1 binding.

Both Gateway Workers use dedicated D1 databases and have a daily `0 3 * * *` UTC schedule. Production has the expected AI binding and 90-day support retention configuration.

## 2. Production settings observed

- Compatibility date: `2026-11-06`.
- Worker Logs: enabled, persistent invocation logs enabled.
- Traces: enabled, 10% head sampling.
- Query-string redaction: enabled.
- The active version metadata points to repository commit `1616545a2e204cb378e2c824299412ca20ef598b`.
- The production deployment was last changed on 2026-11-11.

The initial read-only comparison during this audit measured 110 commits ahead of the active Production source. A later comparison against main at `87dc6535c4f952d2fc09589cac3d7d074963d7b7` measured 154 ahead / 0 behind; after the documentation-only #294 merge, the current `241a5bfe986e10552508da7b3d133763820c7323` main head is 155 ahead / 0 behind. This is Git-history distance, not a recommendation to deploy all commits. The deployed Worker is therefore materially behind the current source. A successful source change or version upload must not be mistaken for live traffic.

## 3. Preview settings observed

- Compatibility date: `2026-11-08`.
- Worker Logs: enabled, persistent invocation logs enabled.
- Traces: disabled.
- Query-string redaction: disabled.
- Active version v10 was deployed on 2026-11-20, but its active version metadata did not contain a repository commit annotation.

This is a real configuration drift: the current Preview workflow source requests query-string redaction, but the live Preview Worker settings do not reflect it. The workflow already contains a post-deployment assertion for redaction; it must be run through the approved Preview release path and its result inspected. No Preview deployment was triggered by this audit.

## 4. D1 migration state

Read-only queries against `sqlite_master` confirmed the expected Gateway tables exist in both databases. Read-only reads of `d1_migrations` returned:

| Migration | Production | Preview |
|---|---|---|
| 0001 workspace tasks | Applied | Applied |
| 0002 principal identity foreign keys | Applied | Applied |
| 0003 support inbox | Applied | Applied |
| 0004 support retention runs | Applied | Applied |
| 0005 support ticket status history | Applied | Applied |
| 0006 support message idempotency | **Missing** | **Missing** |
| 0007 append-only admin audit events | **Missing** | **Missing** |

The current repository contains migration 0006. A separate Admin Panel change adds migration 0007 for append-only administrator audit events. Neither change was present in the live D1 ledger at the time of this read-only audit. The current Gateway readiness check expects the `support_message_idempotency` table; the Admin Panel audit routes additionally require `admin_audit_events`. Deploying those Worker changes before their respective additive migrations are applied would fail their database contracts.

## 5. Pipeline hardening delivered in this phase

- Added a read-only Production D1 preflight. A production release with `deploy=true` now stops before uploading a Worker version unless migrations 0001–0007 are recorded as applied and both `support_message_idempotency` and `admin_audit_events` tables exist. The script performs SELECT-only Cloudflare D1 API queries; it never applies a migration.
- Added unit tests for the migration-ledger validator and its read-only Cloudflare API request.
- Extended the isolated Preview workflow's migration verification to require migrations 0006 and 0007 plus the `support_message_idempotency` and `admin_audit_events` tables after its existing migration-apply step.
- Preserved the manual-only Production release workflow and its default `deploy=false` behavior.

The Production workflow does not automatically apply migrations. The owner must review and explicitly authorize the additive production D1 migration separately, then rerun the preflight. This avoids silently changing production data/schema as a side effect of a code deployment.

## 6. Release blockers and next actions

1. Review migrations 0006 and 0007, including their ordering and compatibility implications.
2. Obtain explicit authorization before applying either additive migration to Production D1.
3. Apply and verify migrations 0006 and 0007 in isolated Preview through the reviewed Preview workflow.
4. Verify Preview query-string redaction and trace configuration using the deployed settings readback.
5. Reconcile the 155-commit Production source gap by reviewing the complete current source and CI, not by blindly deploying latest main.
6. Run Production validation-only first. A real Production traffic change requires the explicit `deploy=true` workflow input and a reviewed release commit.
7. Confirm live health/readiness, route smoke checks, deployment metadata and rollback readiness after any approved release.

## 7. Explicit non-actions

No production or preview migration, Worker deployment, traffic split, secret, Access policy, account setting, database content, GShop resource or social account was changed during this audit.


## Current mainline comparison — 2026-11-23 12:54 UTC

A subsequent exact commit comparison was run after the documentation-only #294 merge.

- Current main: `241a5bfe986e10552508da7b3d133763820c7323`.
- Production Worker active-version source annotation: `1616545a2e204cb378e2c824299412ca20ef598b`.
- Git comparison: **155 commits ahead / 0 behind**.
- The extra commit since the prior 154-ahead checkpoint is the documentation-only Release Status update; no Gateway runtime file was changed by that commit.
- Preview remains at the last read-only observed v10 state until a manual Preview release and control-plane readback prove otherwise.
- Production and Preview D1 migration 0006/0007 state remains the last read-only observed state; no migration is claimed by this comparison.

No Cloudflare configuration or runtime resource was queried or modified as part of this Git-only comparison. Repeat the live control-plane and D1 readback immediately before a release decision.
