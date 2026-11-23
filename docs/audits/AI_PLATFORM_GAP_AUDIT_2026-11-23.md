# AI Platform gap audit — 2026-11-23

## Existing, source-verified implementation

| Capability | Current evidence | Status |
|---|---|---|
| Public AI Gateway | Cloudflare Worker source and documented routes | Implemented |
| Frontend connection | Support assistant and Academy tutor call the Gateway | Implemented |
| AI provider | Workers AI adapter, bounded output and timeout | Implemented |
| Request validation | Bounded JSON body/message and normalized request envelope | Implemented |
| Rate limiting | D1-backed per-IP buckets on assistant and support reply paths | Implemented |
| Request correlation | Validated or generated UUID request IDs returned in responses | Implemented |
| Error handling | Stable JSON errors, 429/503 handling and grounded fallback | Implemented |
| Admin authentication | Cloudflare Access JWT independently verified by Worker | Implemented for administrators |
| Consumer authentication | No public consumer account/session system | Not implemented |
| Hub pairing | No live Gateway-to-Hub private connection | Not implemented |
| Public AI streaming | `/v1/assistant/chat/stream` SSE route, bounded and knowledge-grounded; existing JSON route retained | Implemented and merged to `main`; Production activation not asserted |
| Private Hub streaming | No paired Gateway-to-Hub stream or remote agent transport | Not implemented |

## Frontend behavior

The public support assistant defaults to a browser-local guide. Online mode requires explicit per-question consent and sends only the current question without browser credentials. The Academy tutor also uses the public Gateway route. Both bounded JSON and SSE source routes are covered by CI; a merged Worker version is not proof of live Production activation. The browser must not store provider keys or claim a private Hub session.

## Key architectural distinction

Cloudflare Access protects the administrator console; it is not a consumer identity provider. Public assistant rate limiting is not user authentication. Public GitHub metadata is not Hub runtime health. The local-first Hub remains the authority for owner identity, private memory, files, tasks, policy, approvals and agent execution.

## Required next implementation

The secure Hub pairing contract is recorded in `docs/backend/HUB_GATEWAY_CONTRACT.md`. The next coding phase must begin in the Hub repository by implementing an owner-initiated, short-lived pairing client and a narrowly scoped status/capability API. The Gateway must fail closed when pairing is absent or revoked. No public tunnel to the local API is acceptable.

## Validation status — updated 2026-11-23

The A1–A6 implementation PRs are merged to `main`. The public AI Gateway and SSE source passed exact-head Gateway CI, Workflow Security and Quality checks.

- PR #273's final SSE source commit `d2f7d3aeda25b59feb1521f6b485c0306b2c0574` passed Quality, Gateway CI and Workflow Security.
- PR #291 added the bounded SSE assertion to the manual post-deploy Preview acceptance path. Its CI passed repository tests, isolated D1 migration checks, Academy Chromium E2E and the accessibility/responsive browser audit.
- PR #291 did not dispatch the manual Preview release, deploy a Worker or prove that the active Preview/Production version is serving SSE.
- The latest read-only Cloudflare audit records Preview v10 and Production v14; source provenance, migration state and configuration readback remain separate release gates.

API contract, provider, browser-client, OpenAPI and repository checks are therefore no longer deferred. Live Preview SSE acceptance and Production activation remain pending until the approved release workflow is actually dispatched and its active version and smoke evidence are read back.

Private Hub pairing, consumer cloud identity and remote agent execution remain unimplemented; no public Gateway claim implies access to private Hub state.
