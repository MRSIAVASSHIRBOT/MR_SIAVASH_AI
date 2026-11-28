# Content Publishing Schema and Release Gate — legacy local phase label

> **Phase taxonomy clarification (2026-11-28):** This filename/title preserves an earlier Website-local A6 label; it is not the canonical compact A6 phase (Secure public Gateway). The content-publishing and release work described here spans compact A9 (content authoring/publishing) and A14 (production readiness), and expanded A13 (content/publishing engine) and A21 (production/operations). Keep this path for link compatibility; use canonical IDs in portfolio reporting.

## Scope
The A5 server-side content API and schema are merged on main. This document retains the strict release gate: source implementation does not apply a migration or deploy a Worker.

## Required migration
- `0008_content_publishing.sql` creates `content_entries`, `content_revisions`, and `admin_content_audit_events`.
- `0009_privacy_safe_analytics.sql` creates `privacy_safe_analytics_daily` for the A12 opt-in aggregate analytics contract. Current Gateway readiness and release preflight require this table as well as the A5 content tables.
- The Production preflight verifies the complete required migration set 0001–0009 and required tables using bounded SELECT-only queries. It never applies migrations or reads application rows.
- The isolated Preview workflow applies its additive migrations to the dedicated Preview D1, then verifies migrations 0004–0009 and all required tables before Worker deployment.

## Release order
1. Confirm the A5 implementation is merged on main and exact-head Gateway/OpenAPI/security checks pass.
2. Complete A3 Preview SSE acceptance (#291) against the intended Preview source.
3. Run the manual Preview workflow to apply and verify migrations 0008 and 0009 on the dedicated Preview D1.
4. Exercise the published-only API and admin editorial workflow; verify SSE, source-to-runtime provenance, required tables, observability redaction and route/access behavior.
5. Obtain owner-reviewed Preview release acceptance.
6. Run the SELECT-only Production preflight and separately authorize any Production D1 migrations.
7. Only after the separate owner gate, perform the manual Production Worker release.

No live D1 migration, Worker deployment, traffic change, secrets update, Access policy, DNS or schedule change is included.
