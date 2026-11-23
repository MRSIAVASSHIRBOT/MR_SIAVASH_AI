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
| Streaming response | Current public assistant returns bounded JSON | Not implemented |

## Frontend behavior

The public support assistant defaults to a browser-local guide. Online mode requires an explicit per-question consent and sends the current question without browser credentials. The Academy tutor also uses the public Gateway route. The browser must not store provider keys or claim a private Hub session.

## Key architectural distinction

Cloudflare Access protects the administrator console; it is not a consumer identity provider. Public assistant rate limiting is not user authentication. Public GitHub metadata is not Hub runtime health. The local-first Hub remains the authority for owner identity, private memory, files, tasks, policy, approvals and agent execution.

## Required next implementation

The secure Hub pairing contract is recorded in `docs/backend/HUB_GATEWAY_CONTRACT.md`. The next coding phase must begin in the Hub repository by implementing an owner-initiated, short-lived pairing client and a narrowly scoped status/capability API. The Gateway must fail closed when pairing is absent or revoked. No public tunnel to the local API is acceptable.

## Validation deferred

API contract validation, automated tests, browser checks and CI are deferred until all A1–A6 phase PRs are open, per the requested workflow. This report is a source review and does not claim runtime pairing or streaming acceptance.
