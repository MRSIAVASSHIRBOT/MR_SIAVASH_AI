# A7 AI Chat & Multimodal Interface Audit — 2026-11-29

- **Expanded phase:** A7 — AI Chat & Multimodal Interface
- **Audit baseline:** `main` at `75e1aeea4293ab6276675a24fd4976b6492f2404`
- **Phase posture:** TEXT CHAT AND SSE PARTIALLY IMPLEMENTED / MULTIMODAL INPUT NOT IMPLEMENTED
- **Audit type:** Read-only client, API, provider and test review

## 1. Existing chat interface

The floating support assistant currently provides:
- a browser-local search/guide mode;
- an explicitly selected online assistant mode;
- separate privacy acknowledgement for each online question;
- bounded text question submission;
- JSON response handling and a separate server-sent events (SSE) streaming path;
- bounded same-origin source references;
- visible status and fallback messaging.

The frontend renders assistant/user content through text nodes. The Gateway exposes JSON and SSE routes, bounds request bodies, filters untrusted prior history, rate-limits requests, and uses verified site context. A configured Workers AI adapter may generate grounded text; otherwise the API returns verified knowledge. The streaming provider adapter has explicit capability limitations: the inspected contract does not claim provider-side cancellation or a complete stream-timeout guarantee.

## 2. Multimodal capability inventory

The inspected support client, Gateway request handling, assistant provider, OpenAPI contract and relevant tests establish a text-oriented assistant envelope.

No verified end-to-end support was found for:
- image upload or image URL input to the assistant;
- audio recording, audio file upload, speech-to-text or speech responses;
- video upload or frame extraction;
- arbitrary document attachment ingestion;
- attachment malware scanning, content-type sniffing, storage lifecycle or deletion;
- multimodal message rendering and accessibility alternatives.

The fact that the broader website has image, media or subtitle-related pages does not establish that those files can be submitted to the AI assistant. The local Subtitle Studio explicitly keeps selected media and subtitle text in the browser; it is not an AI upload endpoint.

## 3. Security and privacy constraints

Multimodal support must not be added as a generic file input that forwards arbitrary bytes to a model. Before implementation, the product needs:
- explicit per-attachment and per-request consent;
- a file type and size allowlist enforced by the server;
- content-type verification from bytes rather than client filename alone;
- bounded decoding, dimensions, duration, page count and token/frame budgets;
- malware and active-content handling appropriate to supported formats;
- private object storage, short-lived references and server-side ownership checks after A1;
- deletion and retention semantics before storage;
- safe handling of embedded prompt injection in images/documents and untrusted transcription text;
- no exposure of attachment URLs, secrets or private metadata in logs;
- explicit fallback when a provider/model does not support the requested modality.

Audio/video capture must have a clear user-initiated start/stop control and a visible indicator. No background recording or hidden capture is acceptable.

## 4. Gaps

### A7-G1 — Dedicated chat route and session UX

The current chat is embedded in a support panel rather than a full chat workspace. A7 should build on the A6 workspace boundary and A1 identity contract rather than extend the public support widget into a private chat store.

### A7-G2 — Message and attachment schema

The current text request contract does not define typed multimodal message parts, attachment metadata, content provenance or processing status.

### A7-G3 — Provider modality capability registry

The provider interface needs explicit per-model capabilities for text, image, audio input/output, video/frame processing, context limits and cancellation behavior. The UI must not expose a modality that the selected provider cannot fulfill.

### A7-G4 — Streaming lifecycle

The existing SSE path needs complete UI-level handling for reconnect policy, partial output, terminal error, stream timeout, cancellation limitations, duplicate events and accessible announcements.

### A7-G5 — Secure attachment lifecycle

Upload, quarantine, scanning, processing, temporary access, deletion and retention have not been established for assistant attachments.

### A7-G6 — Multimodal evaluation

A modality-specific evaluation set is required for OCR/vision grounding, transcription quality, language and RTL behavior, prompt-injection resistance, refusal/fallback behavior and accessibility.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Text chat request/response | IMPLEMENTED IN PUBLIC SUPPORT ASSISTANT |
| SSE streaming endpoint and client path | IMPLEMENTED IN SOURCE; LIFECYCLE LIMITATIONS OPEN |
| Verified source references and knowledge fallback | IMPLEMENTED IN SOURCE |
| Explicit per-question online consent | IMPLEMENTED IN INSPECTED CLIENT |
| Dedicated private chat route | NOT IMPLEMENTED |
| Durable private chat history | NOT IMPLEMENTED; A1/A6 DEPENDENCY |
| Image input | NOT IMPLEMENTED |
| Audio input/transcription/output | NOT IMPLEMENTED |
| Video input/frame extraction | NOT IMPLEMENTED |
| Document attachments | NOT IMPLEMENTED |
| Attachment storage, scanning and deletion | NOT IMPLEMENTED |
| Provider modality capability registry | NOT IMPLEMENTED |
| Multimodal safety/evaluation suite | NOT IMPLEMENTED |

## 6. Safe implementation sequence

1. Finish A1 identity and A6 private workspace architecture before durable chat or attachment ownership.
2. Stabilize text/SSE streaming UX and its explicit timeout/cancellation limitations.
3. Add a typed message-part schema while keeping text-only behavior backward compatible.
4. Add image support first with strict size/type/dimension limits, private short-lived storage and explicit user consent.
5. Add audio only after a documented capture, transcription, retention and deletion lifecycle.
6. Add video/document processing only with bounded extraction and modality-specific security tests.
7. Add capability-aware provider routing and evaluation before enabling each modality in the UI.

## 7. Decision

**A7 is partially implemented.** The product has a text-based public assistant with JSON and SSE paths, but it does not yet have a full chat workspace or multimodal file, image, audio and video interaction. Do not advertise multimodal capability until an end-to-end, consented, secure upload-to-response flow is implemented and tested.

This audit was read-only. No media was uploaded, no model inference was invoked, and no Gateway, storage, database, secret or deployment state was changed.
