# A12 Admin & Control Center Audit — 2026-11-29

- **Expanded phase:** A12 — Admin & Control Center
- **Audit baseline:** `main` at `369b54405e7c8f4fb55d8b115075856a3dcce94e`
- **Phase posture:** PROTECTED ADMIN SURFACES IMPLEMENTED / END-TO-END OPERATIONAL ACCEPTANCE OPEN
- **Audit type:** Read-only admin UI, Worker authorization, API and release evidence review

## 1. Existing administrative surfaces

The repository contains a dedicated `admin-support.html` entry point with noindex/nofollow metadata. It is not exposed through public site navigation. The Cloudflare Gateway protects `/admin` and `/v1/admin/*` through Cloudflare Access and independently validates the Access JWT in the Worker, including signature, issuer, audience, time claims and administrator allowlist.

The Gateway source contains administrator operations for support-ticket list/detail/reply/status, support retention history and privacy-safe aggregate analytics. The editorial publishing workstream also provides Access-protected administrative content workflows in the Gateway and D1-backed content service.

These are bounded operational interfaces, not a general-purpose administrator console with arbitrary access to private Hub state or EL_AGENT devices.

## 2. Security controls and limits

The inspected architecture and tests establish:
- administrator routes are separated from public navigation and search indexing;
- Access is enforced at the edge and JWT claims are revalidated by the Worker;
- administrator identity is restricted by an allowlist;
- public and administrator route classes are distinct;
- analytics exposes bounded aggregates rather than raw user-level event records;
- support retention is configured separately from ticket content operations;
- production and preview use separate Workers and D1 databases.

A protected route existing in source does not prove that an authorized administrator can complete every workflow in a real browser. The project release notes explicitly keep end-to-end authenticated browser acceptance as a separate gate.

## 3. Gaps

### A12-G1 — End-to-end admin browser acceptance

A fresh authorized Access browser session must exercise login, session expiry, list/detail, reply/status, analytics and editorial actions in Preview. Anonymous denial alone is insufficient.

### A12-G2 — Least-privilege role model

The current repository describes a single-administrator allowlist. A multi-user role/permission model is not implemented. Do not imply granular roles or team access until server-side policy and negative tests exist.

### A12-G3 — Audit completeness

Every sensitive administrative mutation should have a correlation ID, actor, action, target, timestamp and bounded outcome record. Audit logs must not store secrets, raw credentials or unnecessary support content. Retention and access controls for these events need explicit verification.

### A12-G4 — Operational release readiness

Preview and Production require independent source/version, traffic, binding, D1 migration, retention and rollback evidence. A successful CI run does not prove that remote migrations are applied or that a live administrator workflow is healthy.

### A12-G5 — Recovery and incident controls

The runbooks need verified procedures for administrator lockout, Access policy recovery, credential rotation, emergency revocation, backup/restore and rollback. These operations must be tested without reading or exporting support-record contents unnecessarily.

### A12-G6 — Scope isolation

Admin support, analytics and CMS functions must not imply access to private HUB memory, EL_AGENT devices, consumer account data or arbitrary shell execution. Those systems retain their own authorities.

## 4. Acceptance matrix

| Criterion | Status |
|---|---|
| Dedicated noindex admin entry point | IMPLEMENTED |
| Cloudflare Access protection for admin routes | IMPLEMENTED IN ARCHITECTURE/SOURCE |
| Worker-side JWT signature/claim validation | IMPLEMENTED AND UNIT-TESTED |
| Administrator allowlist | IMPLEMENTED; SINGLE-ADMIN MODEL |
| Support ticket administration | IMPLEMENTED IN SOURCE |
| Privacy-safe aggregate analytics | IMPLEMENTED IN SOURCE |
| Editorial CMS administration | IMPLEMENTED IN SOURCE |
| Authorized end-to-end Preview browser workflow | NEEDS FRESH ACCEPTANCE |
| Multi-role RBAC | NOT IMPLEMENTED |
| Complete mutation audit and retention verification | NEEDS VERIFICATION |
| Current Production/Preview provenance and migration parity | NEEDS FRESH READ-ONLY READBACK |
| Private Hub/device administration | NOT IMPLEMENTED AND OUT OF SCOPE |

## 5. Safe implementation sequence

1. Preserve Access edge protection and Worker-side JWT validation.
2. Complete authorized Preview browser acceptance for every current admin workflow.
3. Verify audit event completeness and redaction with synthetic test records.
4. Add role-based access only when a concrete multi-admin requirement exists; keep deny-by-default policy.
5. Rehearse administrator recovery, revocation and rollback in Preview.
6. Obtain fresh Production and Preview control-plane readbacks before any release or migration.
7. Keep Hub and device operations outside this console until separate pairing and authorization contracts pass.

## 6. Decision

**A12 is substantially implemented for the current single-administrator operational scope.** Access-protected support, analytics and editorial functions exist in source, but authorized end-to-end browser acceptance, audit completeness and fresh live-environment evidence remain open. A12 must not be marked fully complete on the basis of source tests or anonymous-denial smoke checks alone.

This audit was read-only. No administrator session was initiated, no support-ticket contents were inspected, no CMS record was changed, and no Access policy, secret, D1 record, Worker version or traffic allocation was modified.
