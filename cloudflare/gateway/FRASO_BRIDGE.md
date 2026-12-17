# Fraso owner bridge

## Scope

This bridge connects the Access-protected MR_SIAVASH_AI owner console to the existing EL_AI Fraso draft API. It is not a general reverse proxy and is not a HUB connector.

Allowed operations are limited to:

- POST /v1/admin/fraso/drafts: request one encrypted pending draft in EL_AI.
- GET /v1/admin/fraso/drafts/{post_id}: read status for one known draft.
- GET /v1/admin/fraso/status: report whether the server-side secret is configured.

The bridge does not expose a list-drafts operation, delete, edit, approval, or direct publishing endpoint. EL_AI remains responsible for encrypted draft storage, Telegram owner delivery, callback ownership checks, expiry, and one-time publish claiming. The final publish action remains in the Telegram private chat.

## Trust boundaries

1. A user opens the public site's owner-console link. The destination is the existing Cloudflare Access-protected Gateway /admin page.
2. The Gateway verifies the signed Cloudflare Access JWT and checks the identity against its existing ADMIN_EMAILS allowlist for /v1/admin/*. Fraso operations require an additional exact match in FRASO_ADMIN_EMAILS.
3. Browser requests use same-origin relative URLs. No bridge key, Telegram token, or API credential is sent to or stored in browser code.
4. The Gateway calls one hard-coded EL_AI Worker origin over HTTPS. Redirects are rejected; request bodies are bounded; the upstream timeout is 8 seconds.
5. The shared secret is sent only as the server-to-server X-ELAI-Bridge-Key header.
6. EL_AI creates the draft and sends a private confirmation preview to the configured Telegram owner. EL_AI's callback path enforces owner identity and prevents a pending draft from being consumed twice.

The public .well-known/agent-interface.json, UAI endpoints, public content API, and public website remain read-only.

## Secret configuration

Set the same randomly generated value, at least 48 characters long, in two separate Cloudflare Worker secret stores:

- Gateway Worker mr-siavash-ai-gateway, plain-text variable: FRASO_ADMIN_EMAILS (exact owner email allowlist)
- Gateway Worker mr-siavash-ai-gateway: ELAI_FRASO_BRIDGE_SECRET
- EL_AI Worker mr-siavash-el-ir-bot: CHATGPT_BRIDGE_SECRET

Do not add this value to repository files, GitHub variables, browser storage, HTML, JavaScript, URL parameters, issue comments, screenshots, or logs. Do not copy it into chat. Missing configuration must leave the feature disabled; do not weaken that behavior to make tests pass.

The repository change does not configure these secrets or deploy either Worker. Secret provisioning and Production deployment are separate release actions.

## Operational behavior

- POST body: exactly {"text":"..."}, 1–3800 characters.
- Status lookup accepts only a canonical UUID returned by the draft-creation response.
- Creation is limited to five requests per minute per rate-limit bucket.
- The Gateway emits structured metadata-only log events. It must not log post text, Telegram payloads, response bodies from failed upstream requests, or the shared secret.
- If the upstream response is lost, the client must not automatically retry. The owner checks the private Telegram chat first; this avoids accidental duplicate drafts.
- A successful draft response means only that EL_AI accepted the pending draft. It does not mean the post was published.

## Acceptance checks

- Requests without a valid Cloudflare Access JWT return 401 before contacting EL_AI.
- Missing Gateway secret returns bridge_configured: false; create/status requests fail closed.
- The only upstream URL is the fixed EL_AI Fraso endpoint.
- Create accepts only the bounded text property and forwards only that property.
- Status reads require one canonical known draft ID.
- Upstream failures are sanitized; no upstream secret or internal error detail is returned to the browser.
- Logs contain request IDs, operation/result metadata and draft IDs only, never post content or credentials.
- Telegram approval and EL_AI's existing duplicate-consumption protections remain the final publication gate.
