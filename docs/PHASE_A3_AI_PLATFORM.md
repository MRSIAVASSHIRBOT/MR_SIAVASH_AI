# Phase A3 — AI Platform Gateway contract

This document describes the required boundaries for the AI-facing site layer. Existing Gateway functionality must be verified against the live contract before adding duplicate endpoints.

## Request lifecycle
1. Frontend sends only the current user-approved question to the same-origin or explicitly allowlisted gateway.
2. Gateway validates request shape, size, identity/session if applicable, rate limits, and origin.
3. Gateway selects a provider adapter using server-side configuration; secrets never reach the client.
4. Provider output is bounded and validated. Grounded mode requires references from approved knowledge sources.
5. Response is normalized with mode, source references, request ID and safe error status.
6. Logs capture metadata only, redact credentials and sensitive content, and apply retention limits.

## Session and streaming
Streaming is optional and must not be assumed until provider and deployment support is verified. If implemented, enforce total output/time limits, cancellation, backpressure, and safe error signaling. Session history must be explicit, bounded, user-controlled and subject to privacy policy; avoid storing chat history by default.

## Abuse/security controls
- Rate limits and bounded message/history sizes.
- Validation and allowlisted provider/model selection.
- No client-provided role/system messages treated as trusted.
- No arbitrary tool execution, external side effects or cross-project access without separate authorization and human approval.
- Fail safely to verified knowledge or a clear unavailable response.
- Sources must be bounded and safe same-origin or allowlisted links.
- Secrets and provider credentials remain server-side.

## Acceptance checklist
- [ ] Frontend-to-Gateway API contract verified.
- [ ] Provider adapter selection and fallback tests.
- [ ] Authentication/session boundary documented (no false claims of consumer login).
- [ ] Request, response and history limits enforced.
- [ ] Rate-limit and error mapping tests.
- [ ] Streaming contract, cancellation and timeout tests if streaming is enabled.
- [ ] Grounded response source validation.
- [ ] Request ID, privacy and redaction checks.
- [ ] No direct client access to Hub or private runtime data.
