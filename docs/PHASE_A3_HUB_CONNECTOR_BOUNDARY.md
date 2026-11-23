# Phase A3 — Secure Hub Connector Boundary

## Current verified state

The site Gateway provides a public, bounded, knowledge-grounded assistant API with JSON and SSE response modes. It validates requests, applies rate limits, normalizes provider output, correlates requests, and keeps provider configuration server-side.

A private MR_SIAVASH_HUB_AI connection is **not implemented**. The Hub is a local-first FastAPI control plane. Its documented local operator path uses a local API, owner authentication and bearer sessions; its private memory, task, policy and approval state belongs to the Hub. The site Gateway has no verified service identity, paired Hub endpoint, or live end-to-end connector.

Do not describe the public assistant as using private Hub memory, executing Hub agents, or synchronizing private sessions.

## Required topology

Do not make the Cloudflare Worker call a loopback Hub URL and do not expose the local Hub API directly to the Internet. A public tunnel that makes the whole Hub API reachable would widen the attack surface and bypass the intended project boundary.

The preferred future topology is a **Hub-initiated outbound connector**:

1. An owner explicitly pairs one Hub installation with the site Gateway through an Access-protected administrator flow.
2. The Hub generates and retains its own device key material locally. The Gateway stores only the public identity and the minimum pairing metadata.
3. The connector authenticates outbound to the Gateway using a short-lived, rotatable credential bound to the paired Hub identity. Store only a verifier/hash server-side; never place the credential in browser code, localStorage, source control, or logs.
4. The Hub initiates the network connection or bounded polling. The Gateway never initiates a connection into the owner's private network.
5. The first supported scope is deliberately narrow: public-site assistant requests may be relayed only when the owner explicitly enables the integration and the request is labelled public. No private memory, owner conversation history, private files, arbitrary tools, device control, or task execution may be forwarded.
6. The Hub independently applies its own identity, policy, capability and approval checks. Gateway authentication is not authorization to execute a Hub action.
7. Pairing expiry, credential rotation, revocation, disconnect and failed health checks must disable the bridge without affecting the local Hub runtime.

## Data and trust boundaries

- The Hub remains authoritative for private memory, owner identity, tasks, approvals, tool grants and audit.
- The site Gateway remains authoritative for public website traffic, public content and public assistant rate limits.
- No direct database access or shared database credentials between projects.
- No implicit trust based on IP address, tunnel presence, repository ownership or possession of a public URL.
- Public requests must be minimized and explicitly labelled; private context is excluded by default.
- The public assistant must fail closed or use its existing verified-public-knowledge fallback when the connector is unavailable. It must not silently switch to a paid provider or private context.
- Logs may contain correlation IDs, route, status, timing and safe event codes only—not prompts, private context, bearer tokens or secrets.

## Contract required before implementation

The cross-project implementation must version and test:

- Pairing creation, one-time redemption, identity binding, credential expiry/rotation and revocation.
- Health/heartbeat and connector capability/version negotiation.
- A bounded public-query request/response envelope with strict schemas and maximum payload/output sizes.
- Request IDs, idempotency, timeouts, disconnect handling and bounded retries.
- Explicit public/private classification and a hard prohibition on private context forwarding.
- Audit metadata for pair/unpair, scope changes and consequential connector events.
- Rate limits, replay resistance, malformed-message rejection and fail-closed behavior.
- Hub-side tests and Gateway-side tests, followed by a real local Hub ↔ Preview integration test.

## Acceptance checklist

- [x] Public Gateway JSON/SSE interface and public knowledge boundary exist in the site repository.
- [x] Architecture explicitly separates public Gateway data from private Hub state.
- [ ] Owner-mediated Hub pairing and scoped service identity.
- [ ] Hub-initiated outbound connector and health/heartbeat.
- [ ] Versioned public-query relay contract implemented on both repositories.
- [ ] Revocation, expiry, replay, timeout, idempotency and disconnect acceptance.
- [ ] End-to-end Preview test against a running local Hub.
- [ ] Independent security review before enabling the integration in Production.

## Delivery dependency

This is a cross-repository feature. Completing it requires a companion implementation in `MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI`; changes to this repository alone cannot produce a verified end-to-end connection. Until both sides and the Preview acceptance test exist, the integration remains disabled and unimplemented.
