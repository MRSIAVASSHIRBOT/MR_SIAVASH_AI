# Phase A4 — Admin Panel requirements

## Security boundary
Administrative routes must remain behind Cloudflare Access and server-side JWT validation. UI visibility is not authorization. Every server-side action must verify identity, role, scope and resource ownership. Default-deny.

## Admin modules
- Dashboard with safe operational aggregates, not sensitive ticket content by default.
- Content and project lifecycle management.
- Service and AI configuration metadata; secrets are never rendered or exported.
- Message/ticket queue with privacy-minimizing previews and explicit access.
- Logs and errors with redaction, retention and bounded pagination.
- Audit trail for administrator actions.

## Implemented in merged A4 source
- Append-only D1 migration: `0007_admin_audit_events.sql`, sequenced after `0006_support_message_idempotency.sql`.
- Signed Cloudflare Access JWT and administrator allowlist guard the `/admin` page and `/v1/admin/*` APIs.
- Successful support replies and status changes append metadata-only audit events in the same D1 batch as the underlying mutation.
- `/v1/admin/audit-events` provides bounded, cursor-paginated audit history; the console renders it using text nodes rather than untrusted HTML.
- The audit schema rejects UPDATE and DELETE at the database layer.

## Audit event minimum
Record event ID, timestamp, authenticated administrator identity, action, target type/opaque ID, outcome, request ID and safe change summary. Avoid recording secrets, ticket message bodies, authentication tokens, or unnecessary personal information. Audit records should be append-only from the application perspective.

## Requirements checklist

- [x] Cloudflare Access verification and Worker-side JWT validation are present in the existing console.
- [x] Safe aggregate dashboard endpoint and responsive dashboard panel are merged to `main`.
- [x] Bounded, keyset-paginated audit feed and append-only D1 storage are merged to `main`.
- [x] Source: Access-protected, read-only `GET /v1/admin/services` reports D1 connectivity/schema readiness, Workers AI binding presence (not live inference health), and support-retention configuration without exposing secret values; merged in PR #300 with anonymous-denial, authenticated-access and secret-non-disclosure regression coverage.
- [x] Support reply and status mutations record metadata-only audit events in the same D1 batch.
- [x] Execute Gateway tests and isolated D1 migration tests on the merged A4 source and current mainline.
- [ ] Preview acceptance: after the reviewed Preview workflow applies and verifies migrations 0006–0008, authenticate with Cloudflare Access and verify the service-status endpoint/UI, dashboard reads, pagination, support/admin audit behavior, content workflow and request-level fail-closed behavior. Current live Preview D1 still records only migrations 0001–0005; source merge and CI do not prove live acceptance.
- [ ] Complete content/project/service/AI configuration, logs and error-management modules.
- [ ] Review the complete authorization matrix, redaction, observability and CSRF/session boundaries.
- [ ] Obtain independent release approval before any Production D1 migration or Worker deployment.

The A4 source changes are not evidence that migration 0007 has been applied to Preview or Production. No live administrator account, Access policy, production data or Cloudflare configuration is changed by this PR.
