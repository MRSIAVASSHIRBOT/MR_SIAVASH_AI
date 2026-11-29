# A6 AI Workspace Audit — 2026-11-29

- **Expanded phase:** A6 — AI Workspace
- **Audit baseline:** `main` at `75e1aeea4293ab6276675a24fd4976b6492f2404`
- **Phase posture:** BOUNDED ASSISTANT EXPERIENCE IMPLEMENTED / DEDICATED AI WORKSPACE NOT IMPLEMENTED
- **Audit type:** Read-only UI, Gateway, provider, API contract and test review

## 1. Existing AI capabilities

The current public website includes a floating support center with two explicitly separated modes:

1. **Local mode:** a browser-local keyword-ranked guide built from the public search index and module registry. Queries are not sent to the server.
2. **Online assistant mode:** the visitor explicitly switches modes, acknowledges a separate privacy consent for each submitted question, and sends the current question to the public Gateway. The site does not imply consumer identity, durable account history or private workspace persistence.

The Gateway exposes bounded assistant routes:
- `POST /v1/assistant/chat` for JSON responses;
- `POST /v1/assistant/chat/stream` for server-sent events where provider streaming is available.

The backend builds verified site context, bounds request sizes and message history, applies rate limits, and uses the Workers AI adapter when configured. If AI is unavailable or cannot provide a grounded answer, the service falls back to verified public knowledge. The provider adapter validates normalized messages, caps output tokens, classifies provider failures and exposes capability flags rather than claiming unsupported behavior.

## 2. What is not an AI Workspace

The inspected public site does not provide a dedicated AI Workspace with:
- a standalone full-screen conversation workspace and workspace navigation;
- authenticated user-owned conversation collections;
- durable conversation history across devices;
- user-managed model/provider settings;
- file/image/audio attachment ingestion;
- project-specific context spaces with permissioned knowledge sources;
- user-controlled tool/agent execution and task handoff;
- account-level usage and privacy controls.

The floating support assistant is a bounded public help feature. It is not a personal AI workspace and does not execute tools or actions. The Gateway's public assistant API does not establish a consumer account or private session.

## 3. Security and privacy boundaries confirmed

- Online assistant use is opt-in and per-question consented in the front end.
- The online support client sends the current question; it does not silently submit the local conversation transcript.
- Gateway request size, message count, history filtering, output length and rate limiting are bounded.
- Verified site context is the grounding source; model output is untrusted and rendered as text.
- No browser-side provider key or long-lived HUB credential is required.
- No direct browser connection to private HUB memory, files, tasks or agents is established.
- AI fallback is explicit and should not be described as model inference when the model is unavailable.

## 4. Gaps

### A6-G1 — No dedicated workspace shell

The AI assistant is embedded in the support center. There is no dedicated route or workspace shell for AI sessions, projects, model selection, saved prompts and context management.

### A6-G2 — No consumer identity/session dependency

Private conversation ownership and cross-device persistence depend on A1. A6 cannot safely introduce private durable histories until server-authoritative identity, authorization, export/deletion and retention contracts exist.

### A6-G3 — No conversation persistence contract

There is no verified consumer conversation schema with ownership isolation, retention, deletion, export, pagination, concurrency and recovery semantics. The existing assistant request's bounded prior-turn support is not durable storage.

### A6-G4 — No project-scoped context management

The assistant grounds answers in verified public site knowledge. User-uploaded project files, private knowledge collections and scoped retrieval are not exposed as workspace features.

### A6-G5 — No tool/agent execution

The public assistant does not execute tools. Any future tool use must be separately authorized, narrow, schema-validated, budgeted, auditable and gated for consequential actions. HUB runtime remains a separate product authority.

### A6-G6 — Provider lifecycle and observability

The provider adapter's capability flags and typed failures are useful, but model availability, cost/usage visibility, quota behavior, provider outage handling and request-level observability need a dedicated product contract before broader workspace release.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Public help assistant with local default | MET |
| Explicit online mode and per-question consent | MET IN INSPECTED CLIENT |
| Verified-context Gateway JSON assistant | IMPLEMENTED; LIVE ACCEPTANCE MUST BE FRESH |
| Separate SSE streaming route | IMPLEMENTED IN SOURCE; provider stream timeout/cancellation limitations remain |
| Bounded input, history and output | MET IN SOURCE CONTRACT |
| Explicit verified-knowledge fallback | MET IN SOURCE |
| Dedicated AI Workspace route and navigation | NOT IMPLEMENTED |
| Consumer identity and private session | NOT IMPLEMENTED; A1 DEPENDENCY |
| Durable conversation history and lifecycle | NOT IMPLEMENTED |
| File/project knowledge workspace | NOT IMPLEMENTED |
| User model/provider configuration | NOT IMPLEMENTED |
| User-facing tool/agent execution | NOT IMPLEMENTED |
| Workspace usage/privacy/retention controls | NOT IMPLEMENTED |

## 6. Safe implementation sequence

1. Complete A1 identity architecture and session lifecycle before private conversation storage.
2. Define the AI Workspace product boundary and navigation, keeping public help separate from private workspace.
3. Version conversation, message, attachment-reference and project-context contracts with owner-derived access control.
4. Add conversation export/deletion, retention, pagination, idempotency and cross-user isolation tests before storing private conversations.
5. Add a dedicated workspace UI with accessible streaming, retry/error states, cancel semantics that accurately reflect provider capability, and explicit fallback labeling.
6. Add project context only through explicit user selection and server-side authorization; never expose private HUB context by default.
7. Introduce tools only through a separate allowlist, per-tool authorization, budgets, audit trail and approval gates.

## 7. Decision

**A6 is partially implemented.** The public grounded assistant is a real, bounded capability with local and consent-gated online modes. A dedicated private AI Workspace is not implemented. A1 identity, data lifecycle and authorization are prerequisites for durable private workspaces and must not be bypassed by storing histories in localStorage or treating a public assistant endpoint as an account session.

This audit was read-only. No assistant traffic, AI provider settings, secrets, user content, D1 data, Access policy or Worker deployment was changed.
