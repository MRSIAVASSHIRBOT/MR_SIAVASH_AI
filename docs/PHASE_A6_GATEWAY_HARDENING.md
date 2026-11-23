# Phase A6 — Backend & Gateway hardening

This checklist is an implementation and release gate, not a claim that every item is already complete. It preserves the existing Production/Preview separation and the manual Production release gate.

## Existing boundaries verified from repository documentation
- Production and Preview use separate Worker deployments and D1 resources.
- Access protects administrator paths; the Worker verifies the Access JWT and administrator allowlist.
- The public Gateway API has a versioned OpenAPI contract.
- Rate limits, request validation, CORS allowlisting, health/readiness routes, support retention, and release-smoke automation are already documented.
- Production release is independently gated. Do not deploy, change secrets, Access policies, DNS, Cron schedules, traffic weights, or production D1 data as part of routine code work.

## Implemented in this candidate PR

- The Worker's top-level request handler now awaits asynchronous route handlers inside a single exception boundary.
- Unexpected request-path failures return a stable generic 503 response with a correlated request ID.
- Structured failure logs include only the request ID, HTTP method and bounded error name; raw error text, headers, request bodies, credentials and database details are not logged.
- A regression test injects a sensitive D1 exception and asserts that the caller receives only the generic error envelope.

This change is source-level hardening only. It does not change health/readiness semantics, public CORS policy, authentication rules, D1 data, or Cloudflare deployment state.

## A6 acceptance checklist
- [ ] OpenAPI operations, request/response schemas, error codes, and Worker routes remain aligned.
- [x] Existing body limits and JSON parsing fail closed for malformed and oversized payloads; the new top-level exception boundary also contains unexpected asynchronous request failures.
- [ ] CORS accepts only explicitly configured origins and rejects untrusted preflights.
- [ ] Rate limits are applied to public endpoints and administrative workflows as appropriate; avoid leaking raw IPs or secrets in logs.
- [x] The new failure path propagates the request ID to the response and redacted structured log; broader route-by-route logging review remains pending.
- [ ] Liveness and readiness have distinct semantics and do not expose sensitive configuration.
- [ ] Authentication and authorization checks are tested for missing, malformed, expired, wrong-audience, and unauthorized principals.
- [ ] Hub integration remains owner-initiated, authenticated, scoped, and separate from the public site; no public tunnel, wildcard CORS, or browser-held long-lived credentials.
- [ ] Secrets are only provided through protected deployment configuration; never commit credentials or print them in workflow logs.
- [ ] D1 migrations are reviewed for idempotency, ordering, isolation, and data preservation. Do not reapply already-recorded migrations to live databases.
- [ ] Production release requires a separate explicit approval and preflight review; Preview is not a substitute for production acceptance.
- [ ] Deployment verification confirms exact source provenance, bindings, traffic allocation, health, and rollback behavior.
- [ ] Retention schedule completion is verified from non-sensitive audit metadata; a configured schedule alone is not evidence of execution.
- [ ] Backup and restore rehearsal uses a dedicated test target and never overwrites live Production or Preview data.
- [ ] Monitoring, failure alerts, incident response, and rollback runbooks are reviewed.

## Release sequencing
1. Implement code and contract changes in isolated PRs.
2. After all phase PRs are open, run syntax, unit, contract, migration-isolation, browser, security, and workflow checks.
3. Fix failures and rerun affected checks until results are clean.
4. Merge only after checks and reviews; do not merge a PR with failing or unverified acceptance.
5. Production release remains a separate owner-approved action.

## Audit items retained as external operational gates
- Confirm current Preview release provenance with the official workflow and Cloudflare readback.
- Verify a persisted scheduled-retention audit record after a real scheduled execution.
- Perform a backup/restore rehearsal on an isolated target.
- Keep Production deployment gated pending a source, migration, rollback, and operational review.
