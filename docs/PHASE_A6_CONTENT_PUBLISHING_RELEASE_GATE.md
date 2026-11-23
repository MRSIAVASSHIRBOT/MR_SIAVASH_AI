# Phase A6 — Content schema release gate

## Scope
This change makes the A5 server-side content schema a hard release prerequisite. It does not apply a migration or deploy a Worker.

## Required migration
- `0008_content_publishing.sql` creates `content_entries`, `content_revisions`, and `admin_content_audit_events`.
- The Production preflight requires migration 0008 and all three content tables, in addition to support idempotency and administrator audit.
- The isolated Preview workflow applies its own additive migrations to the dedicated Preview D1, then verifies migrations 0004–0008 and all required tables before Worker deployment.
- The Production preflight performs SELECT-only Cloudflare D1 queries with bounded request timeouts; it never applies migrations or reads application rows.

## Release order
1. A3 Preview SSE acceptance (#291).
2. This A6 migration gate.
3. A5 server-side content publishing.
4. Exact-head Gateway, OpenAPI, migration, repository, browser/accessibility and workflow-security checks.
5. Owner-reviewed Preview release and route acceptance.
6. Separate owner-approved Production migration and manual Worker release.

No live D1 migration, Worker deployment, traffic change, secrets update, Access policy, DNS or schedule change is included.
