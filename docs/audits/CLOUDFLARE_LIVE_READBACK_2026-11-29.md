# Cloudflare Live Readback — MR_SIAVASH_AI — 2026-11-29

- **Product:** `MR_SIAVASH_AI`
- **Related phase:** A0 — Platform Foundation / Production & Operations boundary
- **Source baseline observed:** `main` at `cf85162c04a69ef70e70a1ca02a8a311e3441dfc`
- **Readback date:** 2026-11-29
- **Readback type:** Cloudflare control-plane GET operations only
- **Mutations performed:** None

## 1. Scope and method

The Cloudflare account was queried read-only for Worker script inventory, active deployment records, Worker settings, observability configuration, subdomain settings and D1 database inventory. The review was limited to the two MR_SIAVASH_AI Gateway Workers and their named databases.

This is a control-plane snapshot. It is not a production deployment, D1 migration report, data inspection, external penetration test or proof of GitHub Pages publication.

## 2. Production Gateway

- **Worker:** `mr-siavash-ai-gateway`
- **Latest deployment record:** `5d335319-826a-40b0-8d65-cd9fdbe1c4ad`
- **Deployment timestamp:** 2026-11-11 12:31:27 UTC
- **Deployment source:** Cloudflare API
- **Active version ID:** `62e8a337-d804-4748-8bb2-d5e0180ee2f8`
- **Traffic allocation:** 100%
- **D1 binding:** `DB` → `mr-siavash-ai-prod`
- **AI binding:** `AI` is present
- **Workers.dev subdomain:** enabled
- **Preview URLs:** disabled

### Production observability

| Setting | Readback |
|---|---|
| Observability | Enabled |
| Query-string redaction | Enabled |
| Logs | Enabled; persistent invocation logs enabled |
| Log sampling | 100% |
| Traces | Enabled and persistent |
| Trace head sampling | 10% |

The active deployment metadata did not include a Git commit SHA. Its deployment annotation describes a reviewed Gateway deployment but is not sufficient to prove which source commit is running.

## 3. Preview Gateway

- **Worker:** `mr-siavash-ai-gateway-preview`
- **Latest deployment record:** `1f5cda65-e086-446f-a0af-c03ce07697b5`
- **Deployment timestamp:** 2026-11-20 18:24:19 UTC
- **Deployment source:** Wrangler
- **Active version ID:** `5c02fb2b-6d7a-4aed-a3ff-2b0cfeb05f9c`
- **Traffic allocation:** 100%
- **D1 binding:** `DB` → `mr-siavash-ai-preview`
- **AI binding:** `AI` is present
- **Workers.dev subdomain:** enabled
- **Preview URLs:** enabled

### Preview observability

| Setting | Readback |
|---|---|
| Observability | Enabled |
| Query-string redaction | **Disabled** |
| Logs | Enabled; persistent invocation logs enabled |
| Log sampling | 100% |
| Traces | Disabled |

The active deployment metadata did not include a Git commit SHA. The deployment source is Wrangler and the returned annotations do not prove a specific repository commit.

## 4. Confirmed gaps

### CF-A0-1 — Preview query-string redaction is disabled

The Preview Gateway currently reports `redact_query_string=false`, while Production reports `true`.

**Risk:** query-string values may be retained in Preview telemetry when requests include sensitive values in URLs. The application should continue to avoid placing prompts, credentials, ticket text or other sensitive values in query strings regardless of this setting.

**Required closure:** change Preview redaction only through the reviewed Preview release/configuration procedure, then perform a fresh readback proving it is enabled. Review logs/traces handling and verify that sensitive request values are not emitted. This readback did not change the setting.

### CF-A0-2 — Worker source provenance is not established

Neither active Worker deployment record supplied a repository Commit SHA. Runtime smoke success alone cannot establish that the active Worker source matches current GitHub `main`.

**Required closure:** the next reviewed Preview/Production release must record an immutable source SHA in deployment metadata/annotations and verify the exact active version after rollout. Keep Production and Preview evidence separate. The current GitHub `main` SHA is not claimed as the source of either live Worker.

### CF-A0-3 — D1 migration ledgers were not queried

This readback confirmed that the Worker settings reference separate Production and Preview D1 databases. It did **not** query either database's migration ledger, run schema inspection or inspect application records.

**Required closure:** obtain a separately authorized, read-only migration-ledger check and compare the result to the repository's release gate. Do not infer remote migration state from local SQLite tests or CI.

## 5. Required release discipline

1. Keep static GitHub Pages publication, Preview Worker and Production Worker as independent release records.
2. Before Preview rollout, verify the proposed source SHA, the target Worker, isolated Preview D1 ledger, observability/redaction policy, smoke tests and rollback path.
3. Before Production rollout, require a separate explicit owner release decision, backup/restore evidence, D1 preflight, reviewed source SHA, exact Worker/version readback and rollback verification.
4. Never deploy a Worker or apply a D1 migration merely to make A0 appear complete.
5. Do not publish secrets, tokens, raw logs, support content, user prompts or private HUB data in the public site or audit record.

## 6. Change record and conclusion

This was a read-only control-plane review. It did not upload or deploy Worker code, change traffic allocations, change observability settings, modify D1, run migrations, inspect support records, change secrets or Access policies, or edit DNS.

**A0 remains EVIDENCE / ACCEPTANCE PENDING.** The readback improved runtime visibility and confirmed that Preview query-string redaction remains an open privacy issue. Source provenance and remote D1 migration state still require separate evidence and approved release procedures.
