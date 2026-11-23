# Admin Panel phase audit — 2026-11-23

## Existing administration boundary

The Worker serves `/admin` only after Cloudflare Access authentication and independently validates the Access JWT signature, issuer, audience, expiry and configured administrator allowlist. Protected APIs repeat the authorization check server-side. The current console manages support tickets, ticket status/history, administrator replies and retention-run history.

The project currently has a single-administrator operating model. Multi-user administration, content authoring, project editing, general user management, AI configuration and arbitrary service controls are not live features and are not added as pretend controls.

## Delivered in this phase

Added an append-only audit event store and authenticated audit feed, plus a read-only authenticated overview endpoint:

- `GET /v1/admin/overview`\n- `GET /v1/admin/audit-events`

The overview response aggregates ticket counts by state, message count, active rate-limit bucket count, audit-event count, configured retention days and latest completed retention run. It returns only operational aggregates and a request correlation ID; it does not return ticket bodies, contact emails, bearer tokens, raw logs or secret values.

Admin status changes and replies append actor, action, target, request ID, timestamp and minimal status metadata in the same D1 batch as the mutation. The new `admin_audit_events` table has append-only update/delete triggers. The protected audit endpoint returns the latest bounded event list. The existing `/admin` console now renders a compact dashboard and recent audit events. Dashboard loading is independent of inbox loading so a dashboard read failure does not block ticket operations.

## Security and data boundaries

- The endpoint is protected by the same server-side Cloudflare Access validation as existing admin routes.
- Counts are aggregate-only and read-only.
- A single additive D1 migration (`0007_admin_audit_events.sql`) adds the append-only event store and triggers; it has not been applied to live Production or Preview databases by this PR.
- No endpoint exposes raw request logs, private prompts, Hub memory, user files or agent task data.
- The dashboard does not claim to represent full Worker analytics or provider billing/usage.

## Deferred work

Content management, project editing, user administration, AI policy/configuration, service control, full audit-event search and centralized log viewing require separate data models, authorization scopes and acceptance tests. They should not be added to a single-admin support console without explicit product and threat-model review.

## Verification status

Tests cover Access enforcement, atomic audit writes, bounded event retrieval, aggregate counts and append-only SQLite constraints. CI runs after the phase PR set is opened. No production Worker deployment or live D1 migration is included.
