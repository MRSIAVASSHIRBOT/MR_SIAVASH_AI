# A1.2 — Provider-neutral identity, session and profile contract

Status: design contract only. No identity provider is selected, no consumer authentication route is implemented, and no account registration or cloud profile is live.

## Product boundary

- Public browsing and guest-local workspace remain available without account creation.
- Consumer accounts are a separate identity plane from Cloudflare Access administrators and MR_SIAVASH_HUB_AI owner identity.
- Existing `users` and `auth_identities` tables are only the internal-principal/verified-identity mapping foundation. They do not authenticate requests or create sessions.
- All endpoints in the identity section of `docs/backend/openapi.yaml` are marked `x-implementation-status: planned-not-live`. OpenAPI documentation is not evidence that a route exists.

## Authentication and session contract

1. A future implementation must use OIDC Authorization Code + PKCE with S256 only; plain PKCE is not acceptable. One provider and one expected issuer are configured server-side after eligibility, privacy, cost and operational review.
2. The server generates transaction-specific, one-time state, nonce and PKCE verifier, securely binds them to the initiating browser transaction, and consumes them once. Callback validation checks state, nonce, PKCE verifier, exact configured issuer, audience, signature, expiry, not-before and signing-key rotation before using any token. Validate the ID Token nonce before using any token or creating a session.
3. The server maps the verified `(issuer, subject)` pair to an immutable internal principal. Client-supplied user IDs are never accepted as ownership inputs.
4. The browser receives only an opaque random session cookie named `__Host-mr_session`. It must be Secure, HttpOnly, SameSite=Lax (or stricter), Path=/, and omit Domain. Session records and provider tokens remain server-side.
5. Rotate session identifiers after authentication and privilege changes. Enforce idle and absolute expiry, revocation, logout and account-disabled checks on every protected request.
6. State-changing cookie-authenticated requests require a synchronizer CSRF token, strict Origin validation and an explicit content type. The CSRF token may be held in memory; it is not an authentication credential.
7. Identity/session responses use `Cache-Control: no-store`. Callback query values, cookies, CSRF values and provider tokens must be excluded from application logs, analytics and error reports. Reject open redirects and use a fixed same-origin post-login path allowlist.
8. The initial release supports one fixed authorization server. If multi-provider or multi-issuer support is later introduced, implement an explicit authorization-server mix-up defense (for example, validate the authorization response issuer parameter as specified by RFC 9207, or use distinct redirect URIs) before enabling it.

Bearer tokens in browser JavaScript, localStorage, IndexedDB, URLs, service-worker caches or analytics are prohibited for this BFF design.

## Minimal profile contract

The initial private profile permits only:
- `display_name`: optional user-selected label, at most 48 characters;
- `locale`: `fa` or `en`.

Do not store provider email, date of birth, phone number, address, school, gender, avatar image or free-form biography by default. Add a field only after documenting its purpose, necessity, visibility, retention and deletion behavior. Provider claims are not automatically copied into the application profile.

The profile is private by default. Public profile publication is a separate feature and must require a distinct explicit opt-in and field-level visibility policy.

## Authorization and tenant isolation

- Authentication does not imply authorization. Deny by default.
- Derive the internal principal only from the verified server-side session.
- Every profile, workspace read/write/delete/export query is scoped by that principal ID in the database predicate.
- Return a non-disclosing 404 when a resource is absent or owned by another principal.
- Never accept `owner_id`, `user_id`, role, account status or tenant scope from the client.
- Cross-user positive and negative integration tests are a release blocker, including list, read, create, update, delete, export, idempotency replay and concurrent requests.

## Data inventory and lifecycle

| Data | Purpose | Default classification | Lifecycle requirement |
| --- | --- | --- | --- |
| Internal principal UUID | Stable application ownership key | Personal/pseudonymous | Retain only while account-owned records require it; deletion workflow must resolve dependent records |
| OIDC issuer + subject | Map a verified external identity | Personal/pseudonymous | Store only after verified callback; support unlink only with safe recovery path |
| Session hash/metadata | Authenticate a browser session | Secret-adjacent | Store server-side; rotate; expire; revoke; never log raw cookie |
| CSRF token hash/state | Prevent cross-site request forgery | Security metadata | Short-lived; rotate with session; never treat as login credential |
| Display name and locale | Minimal workspace personalization | Personal | User-editable; exportable; deletable |
| Workspace tasks | User-created workspace data | User content | Owner-scoped; exportable; deletable; backup expiry documented |
| Security audit metadata | Investigate abuse and account events | Security/personal metadata | Minimize fields; restrict access; define retention before launch |

No consumer account data is to be collected until a privacy notice and retention schedule are approved. Before public registration, document data controller/contact, provider/subprocessors, processing region, retention periods, backup deletion window, export format, account deletion behavior, incident response, and any guardian-consent requirements applicable to the intended audience. Do not collect age or guardian data unless a reviewed legal/product requirement establishes the minimum necessary mechanism.

## Error and abuse behavior

- Use stable error codes without revealing whether an email or provider account exists.
- Rate-limit login initiation, callback failures and profile writes.
- Bound request bodies and reject unknown fields on security-sensitive writes.
- Apply same-origin allowlists; do not use wildcard credentialed CORS.
- Avoid open redirects: post-login destinations must be relative same-origin paths from a fixed allowlist.
- Recovery and account linking are not specified as live capabilities; do not expose them until separately reviewed and tested.

## Normative security reference

- IETF [RFC 9700 — Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700.html), especially Sections 2.1.1, 4.5, 4.7 and 4.8. It requires PKCE for public clients, recommends it for confidential clients, specifies S256 as the non-disclosing challenge method, and requires transaction-specific binding and CSRF protections. The implementation must follow the RFC rather than treating this summary as a substitute for it.
- IETF [RFC 9207 — OAuth 2.0 Authorization Server Issuer Identification](https://www.rfc-editor.org/rfc/rfc9207.html) if multiple authorization servers are ever supported.

## Release gates

Before any provider connection or public registration:
1. Owner approves a provider scorecard and operational cost/eligibility review.
2. Privacy/data inventory, retention, export/deletion and audience/guardian policy are reviewed.
3. OIDC state/nonce/PKCE, callback, key rotation and session lifecycle tests pass.
4. CSRF, fixation, replay, origin, rate-limit and account-enumeration tests pass.
5. Cross-user isolation tests cover every protected resource and operation.
6. Preview deployment and migration rehearsal pass with synthetic accounts only.
7. Accessibility, keyboard, mobile, logging and incident-response checks pass.
8. Explicit approval is obtained before production secrets, migrations, public registration or deployment.

Until then, keep guest mode as the truthful default and do not display a working-looking registration form.
