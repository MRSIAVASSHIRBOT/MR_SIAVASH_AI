# A8 AI Gateway & API Audit — 2026-11-29

- **Expanded phase:** A8 — AI Gateway & API
- **Audit baseline:** `main` at `75e1aeea4293ab6276675a24fd4976b6492f2404`
- **Phase posture:** CORE PUBLIC GATEWAY IMPLEMENTED / CONTRACT AND OPERATIONS MATURITY OPEN
- **Audit type:** Read-only Worker, OpenAPI, migration, CI and test review

## 1. Existing API foundation

The repository contains a separate Cloudflare Worker Gateway under `cloudflare/gateway/`, with distinct Production and Preview Workers and isolated D1 databases. The Gateway is not the static site and is not the private HUB runtime.

The Worker exposes versioned `/v1` routes for:
- liveness and readiness;
- public module metadata;
- bounded assistant JSON and SSE responses;
- support ticket creation, tracking and messages;
- Access-protected administrator support and analytics operations;
- editorial content read/write paths;
- privacy-safe aggregate analytics.

The repository includes a partial OpenAPI 3.1 contract, a custom validator, Gateway tests, a dedicated package and isolated D1 migration files. The API contract explicitly states that it is not a complete inventory of deployed routes; live deployment state must be checked separately.

## 2. Existing safeguards

Source inspection confirms:
- explicit HTTP method and header allowlists;
- exact-origin CORS allowlisting and denial of untrusted origins;
- bounded JSON request-body reads and stable error envelopes;
- request IDs and security response headers;
- endpoint-specific validation, pagination and response limits;
- rate limits for sensitive public routes;
- server-side Cloudflare Access JWT verification and administrator allowlisting;
- separate Production and Preview D1 bindings;
- typed assistant-provider errors, bounded messages/output and verified-knowledge fallback;
- privacy-safe aggregate analytics with fixed event/route enums and no raw analytics payload storage;
- isolated migration tests and Gateway CI separate from static Pages CI.

The assistant provider uses a normalized Workers AI adapter. It validates message envelopes, caps output tokens, exposes capability flags and avoids automatic retries. Streaming support is distinct from the JSON response path.

## 3. Critical deployment boundary

A green GitHub Actions workflow or successful runtime smoke test does not prove the exact current Worker source, version, traffic allocation, D1 migration ledger, secret bindings or Access policy. Production and Preview must be audited independently. Static Pages publication is a separate release stream.

The audit does not assert that all source migrations are applied remotely or that every route is currently deployed. It does not run a migration, invoke a production write endpoint, inspect support-ticket contents or change Worker traffic.

## 4. Gaps

### A8-G1 — OpenAPI coverage is partial

The current OpenAPI document explicitly describes itself as a partial route contract. Every implemented route, status code, authentication requirement, request limit, pagination rule, error envelope and idempotency behavior should be represented and validated.

### A8-G2 — Contract parity

The custom validator and tests provide a useful parity check, but the long-term contract should be generated or validated against route schemas to reduce drift between OpenAPI, runtime validators and client types.

### A8-G3 — Authentication model per route

Public, consented, Access-protected administrator and future consumer-authenticated routes must be classified in a route matrix. A public assistant endpoint must not be confused with an authenticated private workspace API.

### A8-G4 — Rate-limit and abuse observability

Rate limiting exists in source, but operational acceptance needs documented per-route quotas, abuse response, safe telemetry, alert thresholds and verification that the Production and Preview bindings are configured as intended.

### A8-G5 — Versioning and compatibility policy

The `/v1` prefix exists. A formal policy is still needed for additive schema evolution, deprecation windows, breaking changes, client compatibility and error-code stability.

### A8-G6 — Runtime provenance and migration evidence

The repository must maintain independent evidence for Worker source annotation, version ID, traffic weight, environment bindings, D1 migration ledger, retention configuration, rollback target and last verified timestamp. Smoke tests alone are insufficient.

### A8-G7 — Cancellation and streaming lifecycle

The assistant provider advertises explicit streaming capabilities, but provider-side cancellation and full stream-timeout guarantees are not available in the inspected contract. API clients must receive truthful capability and terminal-state behavior.

### A8-G8 — Consumer account and private data APIs

No consumer identity/session service is live. Do not add private workspace, conversation, file or profile endpoints until A1 authorization and ownership contracts are implemented and cross-user isolation is tested.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Separate Cloudflare Worker Gateway | IMPLEMENTED |
| Versioned `/v1` route structure | IMPLEMENTED |
| Liveness/readiness and public metadata | IMPLEMENTED IN SOURCE |
| JSON assistant and SSE route | IMPLEMENTED IN SOURCE |
| Support and editorial API surfaces | IMPLEMENTED IN SOURCE; LIVE ACCEPTANCE IS SEPARATE |
| Exact-origin CORS and untrusted-origin denial | IMPLEMENTED AND COVERED BY SMOKE WORKFLOW |
| Request bounds and stable errors | IMPLEMENTED IN SOURCE |
| Access JWT validation for administrator routes | IMPLEMENTED IN SOURCE |
| OpenAPI 3.1 contract | PARTIAL |
| Complete route-to-contract parity | OPEN |
| Formal API deprecation/compatibility policy | OPEN |
| Per-route operational quota/abuse runbooks | PARTIAL |
| Current Worker source and traffic provenance | REQUIRES FRESH CONTROL-PLANE READBACK |
| Remote D1 migration parity | REQUIRES FRESH READ-ONLY LEDGER READBACK |
| Consumer-authenticated private APIs | NOT IMPLEMENTED; A1 DEPENDENCY |

## 6. Next work

1. Generate a complete route inventory from the Worker router and compare it against OpenAPI.
2. Add route-level contract tests for auth class, method, size limit, rate limit, response schema and stable error codes.
3. Establish API versioning, compatibility and deprecation policy.
4. Document per-route quotas and operational alert/abuse runbooks.
5. Add a read-only release evidence collector for Production and Preview that records Worker version/source, traffic, bindings metadata, D1 migration IDs and read-only health checks without exposing secrets or personal records.
6. Keep private account and workspace routes blocked until A1 identity and ownership isolation are accepted.

## 7. Decision

**A8 is substantially implemented at the Gateway foundation level.** The Worker, versioned routes, security controls, tests and isolated release structure exist. A8 cannot be closed until OpenAPI coverage and route parity are complete and live Production/Preview provenance is independently verified.

This audit was read-only. No Worker deployment, traffic change, D1 migration/write, support-ticket read, secret change, Access-policy change or production mutation was performed.
