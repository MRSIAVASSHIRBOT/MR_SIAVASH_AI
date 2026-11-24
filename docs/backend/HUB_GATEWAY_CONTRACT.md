# AI Platform and Hub Gateway contract

Status: **design contract / gap assessment**. This document does not claim that private Hub pairing or remote agent execution is deployed.

## 1. Verified current platform

The current public Cloudflare Worker provides:

- `GET /v1/health/live` and `GET /v1/health/ready`.
- `GET /v1/modules` with bounded filtering and pagination.
- `POST /v1/assistant/chat`, using verified public-site knowledge and the configured Workers AI adapter, with a verified-knowledge fallback.
- Public support-ticket routes protected by one-time bearer tokens.
- Access-protected `/admin` and `/v1/admin/*` routes for support operations and retention history.

The assistant endpoint enforces a bounded message envelope, request timeout, output-token ceiling, D1-backed per-IP rate limiting and request correlation IDs. Browser credentials are omitted. Online support requires a separate per-question consent; the current support client sends the current question only. Client-supplied assistant-role history is not trusted.

Administrator access is separately authenticated through Cloudflare Access and independently validated by the Worker (JWT signature, issuer, audience, expiry and administrator allowlist). This is not consumer account authentication.

## 2. Explicitly missing capabilities

The following must not be described as live:

- Consumer sign-in, user accounts or authenticated cloud workspaces.
- A shared identity/session between the public site and the local-first Hub.
- A live private Gateway-to-Hub connection.
- Public access to Hub memory, private tasks, files, prompts, agent runs or tool results.
- Remote agent execution initiated by an anonymous website visitor.
- Streaming assistant responses; the current assistant contract is a bounded JSON response.

The Hub repository documents a local-first FastAPI control plane with its own owner authentication, bearer sessions, task/policy/approval APIs and a separate pull-driven worker. The local API is not a public service and must not be exposed through an ad-hoc tunnel.

## 3. Required trust boundary

Keep three authorities separate:

1. **Public website:** anonymous content, learning, public project metadata and explicitly consented public assistant questions.
2. **MR_SIAVASH_AI Gateway:** public API policy, request validation, rate limits, public AI provider access, request correlation and administrator-only operations.
3. **MR_SIAVASH_HUB_AI:** owner identity, private memory/knowledge, files, tasks, agent planning, tool policy, approvals and execution audit.

A browser-provided user ID, role, project ID, task ID or claimed permission is never proof of Hub identity or ownership. The Gateway must not become a proxy that bypasses Hub authorization.

## 4. Candidate pairing protocol (not implemented)

A future connection should use owner-initiated pairing rather than publishing the Hub's local API:

1. The owner signs in to the Hub locally and explicitly starts pairing from the Hub operator UI.
2. The Gateway creates a short-lived, single-use challenge bound to the exact website origin, paired client identity, intended environment and requested scope.
3. The Hub-side connector obtains the challenge through an outbound connection and displays the pairing details to the owner.
4. The owner confirms the exact scopes and data classes. The Hub issues a short-lived, revocable credential bound to the pairing and proof-of-possession key.
5. Every Gateway request is authenticated, authorized by the Hub for the current owner, checked against scope and replay/idempotency policy, and recorded in an audit trail.
6. Revocation is available from both the Hub and the Gateway. Expiry, failed authorization, missing Hub availability or policy uncertainty fail closed.

The Hub-side connector must initiate outbound communication; do not expose port 8000 or place a public tunnel in front of the local API. Exact-origin CORS is not authentication.

## 5. Minimum API contract for a later implementation

The first milestone should be read-only and narrow:

- Pairing lifecycle: create challenge, complete pairing, inspect pairing and revoke pairing.
- Capability discovery: return only allowlisted capability identifiers, schema versions and availability state.
- Owner-scoped status: expose only explicitly selected operational status fields; no raw logs, prompts, private task names or memory content.
- Agent action requests: disabled until owner identity, policy checks, one-time approval, idempotency, bounded execution and audit evidence are proven end to end.

Every request/response must include a correlation ID, bounded payload size, stable error code and schema version. Authentication and authorization failures must not reveal whether private resources exist. Secrets must remain in Worker secret bindings or Hub-side protected storage, never in browser code, localStorage, public JSON, logs or error text.

## 5.1 Proposed Website Gateway relay v1 (not implemented)

The cross-repository machine-readable proposal is maintained in the Hub contract repository:
[Website Gateway relay v1 manifest](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/blob/main/contracts/hybrid/website-gateway/v1/manifest.json).

**Status remains proposed.** The manifest marks every endpoint `not_implemented`; it is a contract proposal, not a deployed or merged runtime route. This section records the Website consumer obligations so the public/private boundary is testable before implementation.

### Pairing and connector authentication
- A Cloudflare Access administrator creates a short-lived, single-use challenge bound to Preview or Production, the exact site origin, and the requested scope.
- The owner confirms the challenge inside the authenticated local Hub operator surface.
- The local Hub connector creates an Ed25519 key pair; the private key remains in Hub's protected local key store. Gateway stores the public key and pairing metadata only.
- The Hub initiates all HTTPS polling. Gateway never connects to loopback, port 8000, or any private address.
- Connector requests sign timestamp, single-use nonce, method, exact path, and body digest. Pairing can be revoked from either side.

### First-version data contract
The sole initial scope is `public_assistant:process`. The browser submits only the public message, explicit consent and bounded public context. The Gateway generates `request_id` and `expires_at`; client-supplied request IDs or expiry overrides are rejected.

A short-lived poll credential is returned only to the browser for that one request. The browser sends it in the `X-Relay-Poll-Credential` header; it is never placed in a URL, query string or cookie and remains in memory only. It is scoped to one opaque request ID, expires after 120 seconds, and must not appear in referrers, analytics or logs.

The Hub connector pulls with an opaque cursor bound to its paired connector ID. Repeating the same cursor before lease expiry returns the same batch and lease tokens. Each leased item has a random `lease_token` with at least 32 bytes of entropy, bound to connector ID, request ID and lease deadline. Gateway stores only its hash. Completion requires the current lease token and a valid connector signature. Reclaimed requests receive a new token; stale completion returns `409 lease_not_valid` and cannot overwrite a newer result. Lease tokens are never logged.

The Hub connector receives public untrusted input only. The Website must not send owner IDs, Telegram IDs, private conversation history, memory, private knowledge, tasks, file paths, tool names/arguments, device actions or credentials. Hub-side processing must not read private memory, create/read tasks, inspect local files, discover/execute tools, control devices or bypass approvals. The Gateway returns only bounded plain text and allowlisted public citations.

If the connector is offline, revoked, expired or cannot complete within the bounded request window, the public assistant uses its existing verified-public-knowledge fallback. It must not silently switch to private context or unbounded provider retries.

### Disabled runtime state
- No Hub connector routes or Gateway relay routes are implemented by this Website change.
- No D1 schema, binding, secret, Cloudflare resource or deployment is added.
- No private Hub data is accessible from the public Gateway.
- A7 remains **not implemented** until both repositories implement the contract, isolated security tests pass, and a dedicated local Hub ↔ Preview end-to-end test succeeds.

## 6. Public assistant streaming

The current `main` source includes `POST /v1/assistant/chat/stream` and a Workers AI streaming adapter. The public support client can consume SSE and retains the bounded JSON endpoint as a compatibility fallback. Source-level tests cover event framing, bounded output, cancellation propagation, consent and the public/private boundary. Both paths preserve verified-knowledge grounding, request correlation and D1-backed rate limits.

Merging the source does not prove that the active Production Worker is running this version. Preview and Production activation, browser smoke checks against the deployed version, and rollback readiness remain separate release gates. This public SSE route is not a Hub stream and cannot execute agents or read private Hub data.

## 7. Acceptance gates

Before any live pairing implementation:

- Implement and review the Hub-side pairing client and API contract in the Hub repository.
- Confirm the hosting topology and whether the Hub remains local-only or uses a separately reviewed owner-controlled relay.
- Threat-model challenge replay, token theft, cross-origin abuse, confused-deputy requests, SSRF, scope escalation and revocation races.
- Add isolated tests for authentication, authorization, tenant isolation, idempotency, rate limits, request size, timeouts and fail-closed behavior.
- Verify that public Gateway requests cannot access private Hub state.
- Complete an owner-approved end-to-end test in an isolated Preview environment before considering Production.

## 8. Current phase result

The public AI Gateway, its JSON/SSE assistant routes and frontend clients now exist in `main` source. Gateway CI verifies the source contract; live Production activation must be verified independently. Consumer cloud identity and private Gateway-to-Hub pairing remain unimplemented. **No Hub connection is implied** until an owner-initiated pairing endpoint and owner-controlled connectivity model exist.
