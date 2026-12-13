# A1 Consumer Identity Implementation Plan

- Product: `MR_SIAVASH_AI`
- Status: planning baseline; no consumer authentication provider selected or connected
- Branch baseline: `0f695273266acb078e99809f4b89825e23952ec4` (2026-12-13)
- Scope: guest-first public platform, then optional private accounts after policy and provider gates

## 1. Product decision

The product direction is an interactive platform with:
- public browsing;
- guest access without account creation;
- optional user accounts;
- a private, personalized workspace after successful authentication;
- future AI tools and project spaces;
- a separately authorized future integration with MR_SIAVASH_HUB_AI.

This direction does not authorize collecting credentials, enabling public registration, changing identity-provider settings, or deploying account endpoints.

## 2. Current verified boundary

The current website is a static browser application. Its existing workspace and preferences are browser-local. The Cloudflare Worker currently serves the grounded assistant, public metadata, support routes and Access-protected administration; it does not provide consumer accounts or consumer sessions.

D1 already has internal `users` and `auth_identities` tables and workspace ownership foreign keys in source migrations. These tables are a principal/ownership foundation only. They do not authenticate a browser, establish a session, implement recovery, or authorize a user request.

Administrator Cloudflare Access identity and MR_SIAVASH_HUB_AI owner identity remain separate and must not be reused as consumer identity.

## 3. Target architecture

Use a same-origin Backend-for-Frontend (BFF) boundary:

```text
Browser (public / guest / authenticated UI)
  | HTTPS; no provider tokens in JavaScript
  v
Cloudflare Worker (BFF)
  |-- authentication callback validation
  |-- server-side session lookup, rotation, expiry and revocation
  |-- application authorization (deny by default)
  |-- ownership checks derived from verified session
  |-- versioned profile/workspace APIs
  |
  +--> approved OIDC identity provider (not selected)
  |
  +--> D1 application records (minimal user-owned data)
  |
  +--> future HUB adapter (separate service authorization; not in A1)
```

Required properties:
- immutable internal principal ID; external identity mapped by verified issuer/subject pair;
- opaque random server-side session identifier in a Secure, HttpOnly cookie;
- deliberate SameSite, path and domain scope; CSRF defense for state-changing cookie requests;
- short-lived sessions, rotation, revocation and explicit logout;
- no long-lived provider token, HUB credential or session secret in localStorage, IndexedDB, URLs, analytics or browser bundles;
- every protected request rechecks session validity, role and resource ownership;
- client-supplied user IDs never determine ownership;
- cross-user negative tests are release blockers.

## 4. Guest mode contract

Guest access must work without creating an account or collecting identity data.

Guest capabilities:
- browse public pages, articles and public learning material;
- use explicitly public tools subject to existing rate limits;
- customize non-sensitive appearance/preferences locally;
- optionally save non-sensitive guest state in the current browser with clear local-only labeling.

Guest limitations:
- no private cloud profile;
- no cross-device synchronization;
- no private cloud project storage;
- no access to another person's content or authenticated-only actions.

The UI must distinguish "guest / this device" from "signed in / private account". It must never imply that local browser state is a cloud account.

## 5. Account and personal-data policy gates

Before enabling public registration, record and approve:
1. intended audience and eligibility rules for the identity provider and applicable jurisdictions;
2. whether parental/guardian consent is required for any intended users, and how the product will comply;
3. exact profile fields and purpose for each field;
4. data location, subprocessors, retention, export, deletion and backup deletion behavior;
5. account recovery, identity unlinking and provider migration;
6. abuse controls, rate limits, incident response and support ownership.

Apply data minimization:
- do not request date of birth, phone number, address, school, or other sensitive details unless a documented legal/product requirement makes a specific field necessary;
- do not collect personal data merely to personalize colors, layout or guest preferences;
- provide a clear privacy notice before any account data is collected;
- do not enable account creation until provider eligibility and required consent rules are verified for the target audience.

## 6. Provider evaluation — not yet approved

Evaluate managed OIDC candidates against evidence, not feature marketing:
- standards support: issuer metadata, authorization-code flow, PKCE, state and nonce validation, signing-key rotation;
- BFF compatibility and server-side session/revocation support;
- recovery and MFA/passkey behavior;
- age eligibility and guardian-consent support for the intended audience;
- data residency, subprocessors, retention, export and deletion;
- cost, quota, outage behavior and migration/export path;
- documented security operations and support.

No vendor is selected by this document. Do not connect a provider or create production credentials as part of this planning phase.

## 7. Delivery sequence

### A1.1 — Guest-first product shell
- preserve public routes and existing local workspace behavior;
- add explicit guest identity state and truthful UI copy;
- define public, guest-local and authenticated-only capability metadata;
- verify accessibility, responsive behavior and offline behavior.

### A1.2 — Provider-neutral contracts
- define principal, external identity, session, profile and authorization API contracts;
- extend OpenAPI and threat model;
- define privacy notice, data inventory and retention/export/deletion policy;
- test schema and contract behavior locally only.

### A1.3 — Provider selection gate
- complete the evidence-based provider scorecard;
- verify audience eligibility, consent requirements, privacy and cost;
- obtain explicit owner approval for one provider and its operational responsibilities.

### A1.4 — Authentication implementation
- implement OIDC callback and BFF sessions in an isolated branch/preview;
- no production secrets, public registration or production deployment until approved;
- add login, logout, recovery and session lifecycle tests.

### A1.5 — Private profile and workspace
- add minimal profile and user-owned workspace APIs;
- enforce ownership server-side on every operation;
- add export and deletion flows;
- prove cross-user isolation with positive and negative integration tests.

### A1.6 — AI workspace and project space
- expose tools according to explicit capability and permission contracts;
- keep tool execution and consequential actions behind server-side policy;
- no remote HUB execution or private HUB data access in this phase.

### A1.7 — Separate HUB integration decision
- define a service-to-service trust contract independently;
- preserve HUB owner authentication, policy, approvals and audit;
- never convert a website consumer session into a HUB owner credential.

## 8. Local verification and release gates

Use the repository's existing Wrangler/D1 workflow and isolated local database first. Cloudflare D1 supports local development against an emulated SQLite-backed database; local migrations must be tested before any separate preview migration. Never point a local test at Production.

Required tests:
- OIDC state, nonce, PKCE and callback allowlist validation;
- malformed, expired, revoked and replayed session rejection;
- CSRF and session fixation defenses;
- logout and revocation across tabs/devices;
- rate limiting and account-enumeration resistance;
- cross-user reads, writes, exports and deletes denied;
- ownership derived only from verified server-side principal;
- no credentials in browser storage, URLs, bundles or logs;
- privacy export/deletion and retention behavior;
- guest mode cannot reach authenticated-only endpoints;
- responsive, keyboard and screen-reader acceptance for all auth states.

No A1 milestone is "complete" merely because a login form or UI card exists. Completion requires passing end-to-end tests and a reviewed operational release.

## 9. Explicit non-actions

This plan commit does not:
- create or collect user accounts or credentials;
- select or connect an identity provider;
- change Cloudflare Access, secrets, DNS, production Worker traffic or production D1;
- apply a database migration;
- expose private HUB data or create shared identity;
- publish a sign-up form that implies registration is live.

## 10. Current next action

Implement and verify the guest-first UI contract and provider-neutral API/threat-model specifications. Keep registration visibly "not yet available" until the audience/privacy/provider gates are approved and the full session lifecycle is implemented.
