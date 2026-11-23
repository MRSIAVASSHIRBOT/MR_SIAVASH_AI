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

The current repository main at the start of this audit was 110 commits ahead of the commit recorded in the active Production version. The deployed Worker is therefore materially behind the current source. A successful source change or version upload must not be mistaken for live traffic.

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

The current repository contains migration 0006. The current Worker source's readiness check expects the `support_message_idempotency` table. Deploying that source before the additive migration is applied would fail readiness and could trigger rollback.

## 5. Pipeline hardening delivered in this phase

- Added a read-only Production D1 preflight. A production release with `deploy=true` now stops before uploading a Worker version unless migrations 0001–0006 are recorded as applied and the `support_message_idempotency` table exists. The script performs SELECT-only Cloudflare D1 API queries; it never applies a migration.
- Added unit tests for the migration-ledger validator and its read-only Cloudflare API request.
- Extended the isolated Preview workflow's migration verification to require migration 0006 and the `support_message_idempotency` table after its existing migration-apply step.
- Preserved the manual-only Production release workflow and its default `deploy=false` behavior.

The Production workflow does not automatically apply migrations. The owner must review and explicitly authorize the additive production D1 migration separately, then rerun the preflight. This avoids silently changing production data/schema as a side effect of a code deployment.

## 6. Release blockers and next actions

1. Review migration 0006 and its rollback/compatibility implications.
2. Obtain explicit authorization before applying migration 0006 to Production D1.
3. Apply and verify migration 0006 in isolated Preview through the reviewed Preview workflow.
4. Verify Preview query-string redaction and trace configuration using the deployed settings readback.
5. Reconcile the 110-commit Production source gap by reviewing the complete current source and CI, not by blindly deploying latest main.
6. Run Production validation-only first. A real Production traffic change requires the explicit `deploy=true` workflow input and a reviewed release commit.
7. Confirm live health/readiness, route smoke checks, deployment metadata and rollback readiness after any approved release.

## 7. Explicit non-actions

No production or preview migration, Worker deployment, traffic split, secret, Access policy, account setting, database content, GShop resource or social account was changed during this audit.
