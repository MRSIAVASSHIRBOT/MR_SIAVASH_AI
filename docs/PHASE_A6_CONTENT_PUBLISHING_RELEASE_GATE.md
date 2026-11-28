# Phase A6 — Content schema release gate

## Scope
The A5 server-side content API and schema are merged on main. This document retains the strict release gate: source implementation does not apply a migration or deploy a Worker.

## Required migration
- `0008_content_publishing.sql` creates `content_entries`, `content_revisions`, and `admin_content_audit_events`.
- `0009_privacy_safe_analytics.sql` creates `privacy_safe_analytics_daily` for the A12 opt-in aggregate analytics contract. Current Gateway readiness and release preflight require this table as well as the A5 content tables.
- The Production preflight verifies the complete required migration set 0001–0009 and required tables using bounded SELECT-only queries. It never applies migrations or reads application rows.
- The isolated Preview workflow applies its additive migrations to the dedicated Preview D1, then verifies migrations 0004–0009 and all required tables before Worker deployment.
- The Production preflight performs SELECT-only Cloudflare D1 queries with bounded request timeouts; it never applies migrations or reads application rows.

## Release order
1. A3 Preview SSE acceptance (#291).
2. This A6 migration gate.
3. Confirm the A5 implementation is present on main and exact-head Gateway/OpenAPI/security checks pass.
4. Run the manual Preview workflow to apply and verify migrations 0008 and 0009, then exercise the published-only API, admin editorial workflow and SSE acceptance against the deployed Preview version.
5. Verify Preview source-to-runtime provenance, required tables, observability redaction and route/access acceptance.
6. Obtain owner-reviewed Preview release acceptance.
7. Run the SELECT-only Production preflight, separately authorize any Production D1 migrations, and only then perform the manual Worker release.

No live D1 migration, Worker deployment, traffic change, secrets update, Access policy, DNS or schedule change is included.
