# Phase A3 — AI Platform Gateway contract

This document describes the required boundaries for the AI-facing site layer. Existing Gateway functionality must be verified against the live contract before adding duplicate endpoints. The separate [Hub connector boundary and cross-repository acceptance plan](./PHASE_A3_HUB_CONNECTOR_BOUNDARY.md) defines the currently unimplemented private Hub integration.

## Request lifecycle
1. Frontend sends only the current user-approved question to the same-origin or explicitly allowlisted gateway.
2. Gateway validates request shape, size, identity/session if applicable, rate limits, and origin.
3. Gateway selects a provider adapter using server-side configuration; secrets never reach the client.
4. Provider output is bounded and validated. Grounded mode requires references from approved knowledge sources.
5. Response is normalized with mode, source references, request ID and safe error status.
6. Logs capture metadata only, redact credentials and sensitive content, and apply retention limits.

## Session and streaming

The public Gateway source in `main` includes both `POST /v1/assistant/chat` (bounded JSON) and `POST /v1/assistant/chat/stream` (bounded SSE). The public support client can consume SSE and keeps the JSON route as a compatibility path. The Worker enforces message/rate limits, verified-knowledge grounding, a response-output ceiling, request correlation and a bounded downstream stream lifetime. Source-level tests cover SSE framing, token rendering, cancellation of the downstream reader, safe error events and the public/private trust boundary.

Important runtime limitation: the Workers AI adapter reports that provider-side stream timeout/cancellation is not supported. The Worker can close the client response stream after its deadline, but must not claim that an already-started upstream inference is physically cancelled. No automatic provider retry is performed. The existing Preview/Production runtime smoke workflow checks JSON assistant behavior; it does not yet prove SSE against the currently active deployed Worker. Verify active Worker source/version and run an explicit SSE Preview smoke before describing streaming as deployed.

The public assistant is anonymous; it does not create a consumer account or durable cloud session. It accepts only bounded, untrusted prior user turns when supplied, does not trust client-provided system/assistant roles, and does not provide private Hub memory, file access or agent execution. Avoid storing chat history by default.

## Abuse/security controls
- Rate limits and bounded message/history sizes.
- Validation and allowlisted provider/model selection.
- No client-provided role/system messages treated as trusted.
- No arbitrary tool execution, external side effects or cross-project access without separate authorization and human approval.
- Fail safely to verified knowledge or a clear unavailable response.
- Sources must be bounded and safe same-origin or allowlisted links.
- Secrets and provider credentials remain server-side.

## Acceptance checklist
- [x] Frontend-to-Gateway JSON/SSE API contracts are present and covered by source-level tests.
- [x] Provider adapter selection, bounded output, error normalization and grounded fallback tests.
- [x] Anonymous public assistant boundary documented; no consumer sign-in or durable cloud session is claimed.
- [x] Request, response, untrusted history and stream-output limits are enforced.
- [x] D1 rate-limit, safe error mapping and request-correlation tests.
- [x] Public SSE framing, downstream cancellation behavior, timeout/error events and UI parsing are covered by source-level tests; provider-side cancellation remains unsupported.
- [ ] Run an explicit authenticated/configuration-correct Preview SSE smoke and verify the active Worker version before claiming deployed streaming.
- [x] Grounded response source validation.
- [x] Request ID, privacy and redaction checks.
- [x] No direct client access to Hub or private runtime data; private pairing and remote agent execution remain unimplemented.
