# A1 Identity Architecture Decision Brief — 2026-11-29

- **Product:** `MR_SIAVASH_AI`
- **Phase:** A1 — Identity & Account
- **Status:** DECISION REQUIRED — NO PROVIDER SELECTED
- **Baseline:** `main` at `1b91c6737565d9b83f1905e0fbfb0bbebc0631db`
- **Related audit:** [A1 Identity & Account Audit](../audits/A1_IDENTITY_ACCOUNT_AUDIT_2026-11-29.md)
- **Decision type:** Architecture and personal-data governance; no implementation authorization

## 1. Executive decision

Do not implement consumer registration, sign-in, cloud profiles, or cross-device account persistence yet.

The current public website, browser-local preferences, Cloudflare Access administrator boundary, and private HUB owner identity are separate principals and must remain separate. A consumer identity plane is a new product capability with personal-data, account-recovery, security, operational, and potentially recurring-cost consequences.

The safe next step is to approve a provider-neutral contract and data-lifecycle policy. Selecting a provider and enabling account creation are separate decisions and require explicit product-owner approval.

## 2. Decision drivers

The identity architecture must satisfy these invariants:

1. Authentication establishes a verified principal; it does not grant application permissions.
2. The server is authoritative for principal identity, authorization, sessions, and durable shared data.
3. Resource ownership is derived from the verified session, never from a client-supplied user ID.
4. Authorization is deny-by-default and checks role, tenant (if introduced), and resource ownership.
5. Browser storage is not a credential vault. No long-lived access token, refresh token, provider secret, or HUB credential is exposed to browser JavaScript.
6. Consumer sessions do not reuse Cloudflare Access administrator identity or HUB owner identity.
7. Data collection is minimized. Retention, export, deletion, recovery, backup and incident handling are designed before collecting account data.
8. Provider outage or account lockout must not silently grant broader access or destroy user data.
9. Sign-in and recovery flows must be accessible, localized, and resistant to enumeration and abuse.
10. Age eligibility, applicable privacy obligations, and any required parent/guardian consent must be checked for the intended audience before enabling account creation.

## 3. Architecture options

### Option A — Managed OpenID Connect (OIDC) provider with a server-side BFF session

**Shape**

- The browser navigates to the provider's hosted authorization flow.
- The Cloudflare Worker acts as the Backend-for-Frontend (BFF), validates the OIDC callback and exchanges authorization codes server-side.
- The Worker issues an opaque, random, short-lived session identifier in a Secure, HttpOnly cookie.
- Session state and revocation are stored server-side. The browser receives no provider refresh token.
- Application roles and resource ownership remain in MR_SIAVASH_AI's authorization layer.

**Advantages**
- Mature sign-in, account recovery and MFA/passkey capabilities may be available without operating a password database.
- OIDC is a standard protocol and reduces direct coupling to one vendor.
- Lower initial operational burden than running a complete identity service.

**Costs and risks**
- Ongoing provider pricing, quotas, data residency and lock-in must be reviewed.
- Provider account deletion/export and recovery behavior may not match product policy.
- OIDC callback, state, nonce, PKCE, cookie and CSRF handling still require careful server-side implementation.
- Provider availability becomes an availability dependency for new sign-ins and some account operations.

**Assessment:** Best candidate for a small team if privacy, age eligibility, data residency, pricing and exportability pass review. No vendor is selected by this brief.

### Option B — Self-hosted identity service

**Shape**

- A separately operated identity service manages credentials, MFA/passkeys, recovery, sessions and identity lifecycle.
- MR_SIAVASH_AI consumes signed identity assertions and maps them to application principals.
- The Worker remains responsible for application authorization and resource ownership.

**Advantages**
- Greater control over deployment, data location, lifecycle and provider portability.
- Potentially easier to align with a custom multi-product identity roadmap.

**Costs and risks**
- The operator assumes responsibility for credential security, patching, abuse prevention, recovery, availability, incident response, backups and migrations.
- A small implementation mistake can expose every account.
- Operating a reliable identity service is a permanent maintenance obligation, not a one-time feature.

**Assessment:** Not recommended for the initial release unless a demonstrated requirement cannot be met by a managed provider and dedicated operational capacity exists.

### Option C — No consumer account system; local-first public workspace

**Shape**

- Public profile and portfolio remain public.
- Non-sensitive preferences and drafts remain browser-local and exportable.
- Private cloud features stay unavailable until a separate identity and authorization plane is approved.
- Administrator Access and private HUB owner identity remain isolated.

**Advantages**
- No new consumer credential or personal-data collection.
- No provider cost or account recovery attack surface.
- Preserves the current working public site and local tools.

**Costs and limitations**
- No cross-device synchronization, private cloud profile, or shared consumer workspace.
- Users must export local work before clearing browser data or changing devices.

**Assessment:** Recommended current operating mode while requirements and governance are unresolved.

## 4. Recommended target shape if Option A is later approved

Use a server-side BFF pattern rather than a browser-held bearer-token SPA.

```text
Browser
  | HTTPS + Secure, HttpOnly session cookie
  v
Cloudflare Worker (BFF)
  |-- OIDC callback validation (state, nonce, PKCE)
  |-- server-side session lookup / rotation / revocation
  |-- application authorization (deny by default)
  |-- resource ownership checks
  |
  +--> identity provider (OIDC)
  |
  +--> application data store (user-owned records only)
  |
  +--> explicit, separately authorized HUB adapter (future)
```

The future HUB adapter must use a dedicated service-to-service authorization contract. A consumer session must never become a HUB owner credential, and a browser must never receive a HUB token.

## 5. Minimum contracts to define before implementation

### Principal

- Immutable internal subject identifier generated by the application.
- Provider issuer and provider subject stored as a unique external identity mapping.
- No authorization decisions based only on email address or display name.
- Email verification status represented explicitly where the selected sign-in method supports it.

### Session

- Opaque, cryptographically random session identifier.
- Secure, HttpOnly, intentionally scoped cookie; SameSite policy selected with the actual navigation flow.
- Server-side expiry, rotation, revocation and logout.
- CSRF defense for state-changing cookie-authenticated requests.
- No session identifiers in URLs, analytics, browser localStorage, IndexedDB, or application logs.

### Authorization

- Authentication and authorization are separate layers.
- Deny by default.
- Every protected request verifies session status and permission.
- Ownership comes from the verified principal and server-side records.
- Cross-user and cross-resource negative tests block release.

### Data lifecycle

Before the first account is created, decide:
- exact profile fields and purpose for each field;
- minimum age and audience eligibility, including any required consent flow;
- data location and subprocessors;
- retention and inactivity behavior;
- user export and deletion semantics;
- backup retention and deletion propagation;
- account recovery and identity-provider account unlinking;
- incident response and breach notification responsibilities.

## 6. Provider evaluation scorecard

No provider has been evaluated or approved yet. Score candidates using evidence, not marketing claims.

| Criterion | Required evidence |
|---|---|
| OIDC correctness | Issuer metadata, signing-key rotation, PKCE, state/nonce support |
| Session compatibility | Server-side BFF flow, revocation, rotation and logout |
| Passkeys/MFA | Supported methods, recovery behavior and enrollment controls |
| Privacy and data location | Data processing terms, region, subprocessors, retention and deletion |
| Age and audience eligibility | Published minimum-age rules and supported consent requirements |
| Exportability | Export of user identity mappings and documented migration path |
| Security operations | Incident history disclosure, security documentation and status reporting |
| Cost | Published pricing, free-tier limits, MAU thresholds and overage behavior |
| Availability | SLA, outage behavior and recovery process |
| Portability | Standard OIDC support and low application coupling |

A provider must fail evaluation if it cannot meet legal/audience eligibility, secure server-side session handling, or the product's deletion and export requirements.

## 7. Explicitly out of scope

This brief does not authorize:
- choosing or connecting a vendor;
- enabling registration or collecting credentials;
- creating a consumer user database or migrating existing browser data;
- changing Cloudflare Access or administrator allowlists;
- issuing shared identity to MR_SIAVASH_HUB_AI or MR_SIAVASH_EL_AI;
- storing user personal data in analytics;
- deploying authentication endpoints.

## 8. Decision record

**Current decision:** Option C remains active. Option A is the preferred candidate for evaluation only if the product owner approves consumer accounts and the provider/privacy review passes. Option B is deferred.

**Required owner approvals before implementation:**
1. Confirm whether consumer accounts are actually required for the first public release.
2. Approve the intended audience, minimum-age/consent policy and profile data minimization.
3. Approve a specific provider after a documented scorecard comparison.
4. Approve the data lifecycle, retention, export, deletion and recovery policy.
5. Approve the resulting threat model and release gates.

Until those approvals exist, keep the current local-first experience and do not create a sign-up form that implies cloud identity exists.
