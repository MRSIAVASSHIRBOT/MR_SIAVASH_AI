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

## Implemented in the current A4 pull request
- Append-only D1 migration: `0007_admin_audit_events.sql`, sequenced after `0006_support_message_idempotency.sql`.
- Signed Cloudflare Access JWT and administrator allowlist guard the `/admin` page and `/v1/admin/*` APIs.
- Successful support replies and status changes append metadata-only audit events in the same D1 batch as the underlying mutation.
- `/v1/admin/audit-events` provides bounded, cursor-paginated audit history; the console renders it using text nodes rather than untrusted HTML.
- The audit schema rejects UPDATE and DELETE at the database layer.

## Audit event minimum
Record event ID, timestamp, authenticated administrator identity, action, target type/opaque ID, outcome, request ID and safe change summary. Avoid recording secrets, ticket message bodies, authentication tokens, or unnecessary personal information. Audit records should be append-only from the application perspective.

## Requirements checklist
- [ ] Access-edge policy and Worker verification independently enforced.
- [ ] Authentication failure, expiry, wrong audience and non-admin tests.
- [ ] Authorization matrix and negative tests for every mutating route.
- [ ] CSRF/session considerations and safe browser headers documented.
- [ ] Pagination, input bounds and rate limits for admin APIs.
- [ ] Secret redaction in dashboard, logs, export and error responses.
- [ ] Content/project/service/AI actions are audited.
- [ ] Sensitive data access is minimized and retention reviewed.
- [ ] Error handling does not disclose stack traces or environment details.
- [ ] Admin acceptance testing is conducted in isolated Preview first.

No live administrator accounts, Access policy, production data or Cloudflare configuration are changed by this requirements document.
