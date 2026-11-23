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

## Implemented in the A4 candidate branch

The current PR adds a limited, source-level increment to the existing Access-protected support console:

- A dashboard endpoint returns aggregate ticket counts by the four allowed statuses; it does not return ticket contents.
- The dashboard UI loads and refreshes those aggregates independently of the support inbox.
- An audit-events endpoint provides bounded (1–50) keyset pagination.
- A new D1 migration, `0006_admin_audit_events.sql`, adds append-only administrator audit metadata with update/delete-blocking triggers.
- Successful administrator replies and status transitions append a metadata-only audit row in the same D1 batch as the support mutation. Message bodies and credentials are intentionally excluded.
- Candidate tests cover no-token denial, aggregate output, audit pagination, metadata-only action logging and SQLite immutability constraints.

This is not a complete CMS or service-management console. Content/project lifecycle management, AI/service configuration, log/error management and broader audit coverage remain future work.

## Requirements checklist

- [x] Cloudflare Access verification and Worker-side JWT validation are present in the existing console.
- [x] Safe aggregate dashboard endpoint and responsive dashboard panel are added in this candidate branch.
- [x] Bounded, keyset-paginated audit feed and append-only D1 storage are added in this candidate branch.
- [x] Support reply and status mutations record metadata-only audit events in the same D1 batch.
- [ ] Execute Gateway tests and isolated D1 migration tests after all A1–A6 changes are complete.
- [ ] Perform authenticated Preview acceptance, including the new 0006 migration, dashboard reads, pagination and audit-write rollback behavior.
- [ ] Complete content/project/service/AI configuration, logs and error-management modules.
- [ ] Review the complete authorization matrix, redaction, observability and CSRF/session boundaries.
- [ ] Obtain independent release approval before any Production D1 migration or Worker deployment.

The A4 source changes are not evidence that migration 0006 has been applied to Preview or Production. No live administrator account, Access policy, production data or Cloudflare configuration is changed by this PR.
