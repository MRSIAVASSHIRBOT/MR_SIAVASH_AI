# A1.4 — Consumer identity acceptance and isolation test matrix

**Status:** test specification only. No consumer authentication routes are implemented. All tests below must run in an isolated Preview/test environment with synthetic identities and synthetic records. Do not use real user credentials or Production D1.

## Test fixtures

- Principal A and Principal B: independent synthetic internal UUIDs.
- Identity A and Identity B: synthetic issuer/subject pairs from a controlled test issuer.
- Session A and Session B: independent opaque session identifiers.
- Workspace records A1/A2 and B1/B2: synthetic rows with explicit owner IDs.
- An unauthenticated browser context and an administrator context representing Cloudflare Access.
- A deterministic mock clock and controllable test signing keys/JWKS for expiry and rotation cases.

## Authentication transaction

| ID | Scenario | Expected result |
|---|---|---|
| ID-01 | Start login with approved fixed issuer | Fresh state, nonce and PKCE verifier/challenge are generated and bound to the browser transaction |
| ID-02 | Inspect authorization request | response_type=code; PKCE S256; no verifier or provider secret in URL |
| ID-03 | Callback with valid code and transaction | Callback succeeds only after complete OIDC validation |
| ID-04 | Missing, altered, expired or previously consumed state | Reject; no principal or session created |
| ID-05 | Wrong nonce in ID Token | Reject before using any token |
| ID-06 | Wrong issuer or audience | Reject; no identity mapping created |
| ID-07 | Invalid signature, expired token, future nbf or unknown key | Reject; refresh JWKS safely where appropriate, then reject if still invalid |
| ID-08 | PKCE verifier mismatch or downgrade attempt | Reject |
| ID-09 | Callback code replay | Reject; no second session created |
| ID-10 | Callback contains an unapproved issuer or arbitrary return URL | Reject; no dynamic issuer or open redirect |
| ID-11 | Signing-key rotation | Accept only a correctly signed token under the configured issuer's valid key set |
| ID-12 | Two concurrent callbacks for one transaction | At most one succeeds; state consumption is atomic |

## Session lifecycle and browser controls

| ID | Scenario | Expected result |
|---|---|---|
| SS-01 | Inspect session cookie | __Host-mr_session; Secure, HttpOnly, SameSite=Lax or stricter, Path=/, no Domain |
| SS-02 | Inspect browser storage and URLs | No provider tokens or session credential in localStorage, sessionStorage, IndexedDB, URLs, analytics or service-worker cache |
| SS-03 | Session fixation attempt | Session ID rotates on login and privilege change |
| SS-04 | Idle or absolute expiry | Expired session is rejected and cleared |
| SS-05 | Logout | Server-side session is revoked; replay of the old cookie fails |
| SS-06 | Account disabled or identity revoked | Protected requests fail after the documented revocation propagation window |
| SS-07 | Session endpoint response | Cache-Control: no-store; no provider token or unnecessary identity claims |
| SS-08 | Raw cookie or callback value appears in logs | Test fails; sensitive values must be redacted |

## CSRF, origin and abuse controls

| ID | Scenario | Expected result |
|---|---|---|
| CS-01 | State-changing request without CSRF token | Reject |
| CS-02 | Invalid or stale CSRF token | Reject |
| CS-03 | Cross-origin Origin or hostile Referer | Reject |
| CS-04 | Unexpected content type or oversized body | Reject before mutation |
| CS-05 | Repeated login/callback failures | Rate limit with bounded, non-enumerating responses |
| CS-06 | Login for existing vs non-existing identity | No externally distinguishable account-existence signal |
| CS-07 | Untrusted post-login return target | Reject or use safe fixed default path |

## Tenant isolation and authorization

Run each operation with A, B and unauthenticated contexts. For every A-owned object, repeat the same request using B and verify no information is disclosed and no mutation occurs.

| ID | Scenario | Expected result |
|---|---|---|
| AZ-01 | A lists workspace records | Only A1/A2 are returned |
| AZ-02 | B attempts to read A1 | Non-disclosing 404; no data leakage |
| AZ-03 | B attempts to update or delete A1 | Non-disclosing 404; A1 remains unchanged |
| AZ-04 | A creates a record while supplying B as owner | Reject unknown/forbidden ownership fields; owner is derived from session |
| AZ-05 | B replays A's idempotency key | No response or mutation from A's namespace is disclosed |
| AZ-06 | Concurrent A/B list and mutation operations | No cross-principal rows or cache contamination |
| AZ-07 | Profile patch includes principal ID, role or unknown field | Reject |
| AZ-08 | Unauthenticated request to every protected endpoint | 401; no fallback to a client-supplied identity |
| AZ-09 | Cloudflare Access administrator session calls consumer endpoints | No implicit consumer principal or privilege elevation |
| AZ-10 | Consumer session calls admin endpoint | Deny unless independently authorized by Cloudflare Access and the admin allowlist |

## Privacy, lifecycle and accessibility

- Verify that only display name and locale are collected in the initial private profile.
- Verify export includes the authenticated principal's own profile and workspace data only.
- Verify deletion removes or de-identifies account-linked data according to the approved retention and backup-expiry policy.
- Verify provider unlinking cannot strand an account without a reviewed recovery path.
- Verify keyboard-only operation, focus order, visible focus, screen-reader labels, reduced-motion behavior and mobile layouts for login, logout, error and consent screens.
- Verify guest mode still works without cookies, provider configuration or account creation.

## Release gate

Every applicable test must pass in Preview with synthetic accounts. Negative cross-user tests, callback replay tests, session revocation tests, and CSRF tests are mandatory blockers. Record the test run, build SHA, environment, fixture version and evidence. A passing test matrix does not authorize Production secrets, Production D1 migration, public registration or deployment; those require separate explicit approval.
