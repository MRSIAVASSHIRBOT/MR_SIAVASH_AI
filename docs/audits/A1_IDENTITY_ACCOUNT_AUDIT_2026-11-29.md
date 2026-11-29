# A1 Identity & Account Audit — 2026-11-29

- **Product:** `MR_SIAVASH_AI`
- **Expanded phase:** A1 — Identity & Account
- **Compact phase mapping:** A1 — responsive/accessibility work is already present; consumer identity/account capability remains a separate unimplemented scope
- **Audit baseline:** `main` at `bcd5549c40b29f968ec73b657e8326cca28f2ae3`
- **Audit type:** Read-only source, contract, test and CI evidence review
- **Phase posture:** BLOCKED ON IDENTITY ARCHITECTURE DECISION / IMPLEMENTATION NOT STARTED
- **Conclusion:** Existing administrator authentication is not consumer identity. No consumer account, private profile or cloud session is live.

## 1. Purpose and scope

A1 covers consumer account identity, sign-in, profile ownership and authenticated session lifecycle. This audit distinguishes those capabilities from:

- browser-local preferences and workspace data;
- Cloudflare Access protection for administrator routes;
- the separate owner identity and authentication boundary inside MR_SIAVASH_HUB_AI;
- public GitHub metadata shown by the website.

No shared identity plane exists between these products. This audit does not select an identity provider, create accounts, collect credentials, change authentication configuration, or deploy services.

## 2. Verified repository and CI baseline

The audited `main` commit is:

`bcd5549c40b29f968ec73b657e8326cca28f2ae3`

The exact-commit GitHub Actions readback recorded all six workflows as successful:

| Workflow | Result | Interpretation |
|---|---|---|
| Quality checks and GitHub Pages deployment | SUCCESS | Repository quality suite and static-site publication path passed |
| Gateway CI | SUCCESS | Gateway syntax and tests passed |
| Workflow Security Audit | SUCCESS | Workflow security audit completed successfully |
| OpenSSF Scorecard | SUCCESS | Scorecard workflow completed successfully |
| Cloudflare Gateway Runtime Smoke | SUCCESS | Configured Production smoke checks passed; not proof of current source provenance |
| Cloudflare Gateway Preview Runtime Smoke | SUCCESS | Configured Preview smoke checks passed; not proof of current source provenance |

CI success verifies the current code paths and tests; it does not imply that consumer account endpoints exist or that a consumer identity provider has been configured.

## 3. Current identity surfaces

### 3.1 Public visitor identity

The public site presents a digital identity and portfolio, but this is public content. It is not a verified account principal and must not be treated as an authenticated user.

### 3.2 Browser-local workspace

The website currently stores selected preferences and workspace state in the current browser profile. Browser storage is untrusted, device-local convenience storage; it is not a secure credential store, account database, or cross-device session.

### 3.3 Administrator authentication

Cloudflare Access protects `/admin` and `/v1/admin/*`. The Worker independently validates the Access JWT and administrator allowlist. This is an administrative access boundary, not a consumer registration/login system. Do not reuse administrator authorization as consumer account authorization.

The repository documents that end-to-end authorized administrator browser-session acceptance remains outstanding. The existence of Access-protected routes does not close that operational acceptance gate.

### 3.4 HUB and EL_AI identity

MR_SIAVASH_HUB_AI remains authoritative for its local owner identity, private memory, tasks, files, tools, approvals and audit trail. The separate Telegram-facing EL_AI client has its own opt-in owner-paired Hub integration. Neither creates a browser account, shared session, or identity federation for MR_SIAVASH_AI.

## 4. A1 capability matrix

| Capability | Current evidence | Status |
|---|---|---|
| Public digital identity/profile | Public portfolio and profile content | IMPLEMENTED AS PUBLIC CONTENT; NOT AN ACCOUNT |
| Consumer registration | No verified consumer account service or identity provider contract found | NOT IMPLEMENTED |
| Consumer sign-in | No consumer login/session flow found | NOT IMPLEMENTED |
| Private user profile | Explicitly documented as not live | NOT IMPLEMENTED |
| Server-authoritative principal | Architecture contract requires it, but no consumer identity service is live | CONTRACT ONLY |
| Session creation/validation | Lifecycle requirements documented; no consumer session implementation found | NOT IMPLEMENTED |
| Session expiry/revocation/logout | Requirements documented; no consumer session lifecycle found | NOT IMPLEMENTED |
| Account recovery | No reviewed recovery flow or provider contract found | NOT IMPLEMENTED |
| Cross-user isolation | Required by platform contracts before shared-data endpoints | NOT IMPLEMENTED / BLOCKING |
| Consumer profile data export/deletion | Data lifecycle is required before collection; no consumer account data plane exists | NOT IMPLEMENTED |
| Admin Access authentication | Access edge plus Worker-side JWT validation | IMPLEMENTED; SEPARATE ADMIN SCOPE |
| HUB owner identity | Separate local-first HUB authority | IMPLEMENTED IN SEPARATE PRODUCT; NOT SHARED |

## 5. Architecture requirements before implementation

The existing `docs/PLATFORM_CONTRACTS.md` already establishes important invariants. A1 implementation must preserve and make them testable:

1. The server is authoritative for identity, authorization, secrets and durable shared data.
2. Authentication establishes a principal; it does not grant permissions.
3. Every protected operation performs server-side authorization.
4. Resource ownership is derived from the verified session, never from a client-supplied user ID.
5. Authorization is deny-by-default and checks both role and resource ownership.
6. Session expiry, revocation, recovery and logout have explicit lifecycle behavior.
7. Cross-user isolation tests block release of any shared-data endpoint.
8. Retention, export, deletion and backup/restore semantics are decided before personal data is collected.
9. Browser localStorage, IndexedDB and service-worker caches are never credential vaults.
10. No long-lived HUB token or provider secret is exposed to browser code.

### Required identity-provider decision

A1 cannot safely proceed to production implementation until the product owner approves an identity architecture. The decision record must compare, at minimum:

- managed OIDC identity provider versus self-hosted identity service;
- supported sign-in methods and account recovery;
- data residency, privacy policy and age-appropriate account handling;
- MFA/passkey support and session revocation;
- server-side session model, cookie policy and CSRF protections;
- rate limits, bot/abuse controls and account enumeration resistance;
- provider availability, exportability, lock-in and cost;
- integration with the existing Cloudflare Worker and future HUB pairing without creating shared authority by accident.

This audit deliberately does not choose a provider or enable sign-up. That choice affects personal data, account recovery, security responsibilities and possible ongoing cost, so it requires explicit owner approval.

## 6. Required threat model and negative tests

Before an A1 implementation can be accepted, the design and tests must cover:

- forged, malformed, expired, revoked and replayed session credentials;
- CSRF, login CSRF, session fixation and cookie scope mistakes;
- open redirects and unsafe callback URL handling;
- account enumeration and brute-force/credential-stuffing controls;
- cross-user reads, writes, exports and deletes;
- privilege escalation and client-supplied role/user/tenant identifiers;
- logout and revocation behavior across tabs/devices;
- recovery flow abuse and recovery-token reuse;
- secret leakage through URLs, logs, analytics, browser storage and error messages;
- provider outage and account-lockout recovery behavior.

Expected controls include HTTPS-only secure cookies, HttpOnly, an intentional SameSite policy, narrow cookie path/domain, CSRF protection where applicable, strict callback allowlists, short-lived sessions, server-side revocation, bounded retries and privacy-aware audit events. Exact settings must follow the selected provider and reviewed threat model rather than be copied blindly.

## 7. Acceptance gates

A1 may be marked DONE only when all applicable gates pass:

1. An owner-approved identity-provider and account-lifecycle decision is recorded.
2. Data classification, retention, export, deletion and recovery policies are approved before collecting account data.
3. Versioned API and session contracts are documented and validated.
4. Authentication and authorization are separate, server-authoritative checks.
5. Cross-user and cross-resource isolation tests pass, including negative cases.
6. Session expiry, rotation, revocation, logout and recovery are exercised end to end.
7. CSRF, callback validation, abuse limits and account enumeration controls pass security tests.
8. No credentials or long-lived tokens appear in browser storage, URLs, client bundles or logs.
9. Accessibility and responsive acceptance cover sign-in, recovery, profile and error states.
10. Observability, incident response, backup/restore and rollback are reviewed.
11. Documentation and public UI accurately describe only the capabilities actually shipped.

## 8. Decision and next action

**A1 remains BLOCKED ON IDENTITY ARCHITECTURE DECISION.**

The current product is correctly documented as having no consumer accounts, private profiles, cloud synchronization or authenticated consumer workspace persistence. This is an intentional and safer boundary, not a defect to patch by adding a quick login form.

The next safe engineering action is a provider-neutral A1 architecture decision brief. Implementation should begin only after the owner chooses and approves the identity model and data lifecycle. Until then, keep public profile content, local browser preferences, administrator Access and HUB owner identity separate.

## 9. Safety and change record

This audit was read-only. It did not create accounts, collect or change credentials, modify Access policies, change secrets, migrate D1, deploy Workers, alter traffic or connect the website to private HUB data.
