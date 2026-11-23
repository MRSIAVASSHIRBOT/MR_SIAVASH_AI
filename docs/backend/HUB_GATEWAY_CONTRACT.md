# AI Platform and Hub Gateway contract

Status: **design contract / gap assessment**. This document does not claim that private Hub pairing or remote agent execution is deployed.

## 1. Verified current platform

The current public Cloudflare Worker provides:

- `GET /v1/health/live` and `GET /v1/health/ready`.
- `GET /v1/modules` with bounded filtering and pagination.
- `POST /v1/assistant/chat`, the stable bounded JSON assistant contract.
- `POST /v1/assistant/chat/stream`, the A3 source-branch SSE route using the same verified public-site knowledge gate, D1 rate limit, request correlation and Workers AI binding; it returns the established JSON fallback when no grounded source or stream-capable provider is available.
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
- Private Hub streaming or live Gateway-to-Hub transport. The public Gateway candidate adds Workers AI SSE; this does not stream private Hub state or agent runs.

The Hub repository documents a local-first FastAPI control plane with its own owner authentication, bearer sessions, task/policy/approval APIs and a separate pull-driven worker. Its existing `backend/mrhub/integrations/cloudflare.py` module is a narrow read-only Cloudflare-resource client using a separate gateway credential and owner-granted `cloudflare.read` tools; it is not a private Hub-pairing client and does not share website identity or Hub owner sessions. The local Hub API is not a public service and must not be exposed through an ad-hoc tunnel.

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

## 6. Public assistant streaming candidate

The A3 source branch adds `POST /v1/assistant/chat/stream` as a separate SSE transport; the existing JSON route remains unchanged. This is repository implementation evidence only, not a Production deployment or Preview acceptance claim. The candidate path keeps the same body/message bounds, verified-site knowledge gate, D1-backed assistant rate limit, trusted user-only conversation context, request ID, exact-origin CORS and generic provider-error handling. It emits `meta`, `token`, `error` and `done` events, enforces a 12,000-character output ceiling and a bounded stream lifetime, and does not forward provider reasoning or upstream error details. When the question has no verified source or the provider cannot start a stream, it returns the established JSON knowledge fallback. The browser client retries the existing JSON route when the separate stream route is not yet available (404/405), preserving compatibility while the static site and Worker releases remain independently gated.

This is a source-branch implementation, not evidence that the Production Worker has been deployed or accepted. Run provider, Worker-stream, browser-cancellation, timeout, partial-frame, privacy and exact-candidate Preview tests before a separately approved Gateway release. Private Hub streams and remote agent execution remain out of scope until the owner-initiated pairing contract is implemented in the Hub repository.
## 7. Acceptance gates

Before any live pairing implementation:

- Implement and review the Hub-side pairing client and API contract in the Hub repository.
- Confirm the hosting topology and whether the Hub remains local-only or uses a separately reviewed owner-controlled relay.
- Threat-model challenge replay, token theft, cross-origin abuse, confused-deputy requests, SSRF, scope escalation and revocation races.
- Add isolated tests for authentication, authorization, tenant isolation, idempotency, rate limits, request size, timeouts and fail-closed behavior.
- Verify that public Gateway requests cannot access private Hub state.
- Complete an owner-approved end-to-end test in an isolated Preview environment before considering Production.

## 8. Current phase result

The public AI Gateway and its frontend client exist in the repository, and the A3 source branch adds a separate grounded SSE assistant transport while retaining the JSON compatibility route. Final CI and isolated Preview acceptance remain pending. This phase makes the distinction between public AI inference and missing identity/Hub capabilities explicit. **The Hub connection remains intentionally unimplemented** until the Hub-side pairing endpoint and owner-controlled connectivity model exist.
