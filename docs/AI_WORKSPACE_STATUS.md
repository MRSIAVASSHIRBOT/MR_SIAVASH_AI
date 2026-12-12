# AI Workspace — implementation status

**Product:** \`MR_SIAVASH_AI\`  
**Date:** 2026-12-12  
**Delivery state:** merged into `main` and included in the verified GitHub Pages deployment for source `0fb25c1f4f31b4be61ca241e7cb579f6f698e4d5` (Quality/Pages run [48976142720](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/48976142720)). The deployment job runs `scripts/verify-pages-publication.mjs` to compare published asset SHA-256 hashes with the source checkout. This verifies the static shell and listed files; it does not mean every menu item has a connected backend or completed user acceptance.

## Product surface

The new \`ai-workspace.html\` route provides a Persian RTL workspace with a responsive side navigation and the categories shown in the Avesta AI reference:

- General: home, site assistant, voice output, account status and smart search.
- Content: text generation, document helper, image generation, local image editor, video generation and image animation.
- Audio: music generation, songwriting assistant, text-to-speech, song identification and music search/playback.
- Development: a local website builder and links to the existing developer tools.

Unavailable capabilities remain visible in the navigation but route to an explicit not-connected explanation. The UI does not claim that a menu item is a working backend.

## Working in this revision

The page registers the existing Service Worker on secure origins. The offline shell is advanced to **v89** and pre-caches the Workspace HTML/CSS/JS, provider-vault core module and its same-origin search index; the navigation document is cached for later offline entry. Gateway chat remains online-only.

| Capability | Implementation | Boundary |
|---|---|---|
| Site chat | Existing Cloudflare Gateway assistant | Only verified public site knowledge; current question only; explicit per-question consent; no stored conversation |
| Personal model connections | Gemini Interactions API, Groq Chat Completions and OpenRouter Chat Completions | Experimental browser BYOK mode; each user's own key; AES-GCM encrypted in IndexedDB using a passphrase; key only decrypted in memory; direct provider requests, no project Gateway hop; CORS/provider policies may block use |
| Smart search | Local \`search-index.json\` index | Same-origin, bounded download and validated result links |
| Document helper | Browser File API | TXT, MD, CSV and JSON up to 1 MiB; no upload; no PDF/Office extraction |
| Image editor | Browser ImageBitmap and Canvas | Rotate 90 degrees and download PNG; PNG/JPEG/WebP up to 6 MiB and 20 megapixels; no AI editing |
| Voice output | Browser Speech Synthesis | Depends on installed device voices; no server TTS; no microphone input |
| Website builder | Escaped static HTML template and sandboxed preview | Local preview/download only; no AI generation, script execution or hosting |
| Developer tools | Links to current Tools, JSON Workbench, Academy and Projects routes | Does not run arbitrary code |

## Not connected

Consumer account registration/login, password recovery, cloud profile, cross-device synchronization, durable private chat history, OpenAI's official API-key connection, AI image generation/editing, video generation, image animation, music generation, songwriting model, audio/video song identification, music catalog and streaming, microphone speech recognition, and remote agent execution remain unimplemented.

The experimental BYOK panel provides one-turn personal text generation through Gemini, Groq and OpenRouter. The shared public Gateway remains restricted to verified site knowledge; it is not a general-purpose shared text-generation endpoint.

The existing administrator Cloudflare Access boundary is not reused for consumer accounts. The public Gateway is not granted new origins or broader permissions for this UI. The provider vault is an experimental personal-browser mode, not a production multi-user secret manager. OpenAI's official guidance says not to deploy API keys in browser/mobile clients; a future OpenAI integration needs user authentication and a server-side secret vault.

## Data handling

- No account password or provider key is sent to MR_SIAVASH_AI, Cloudflare Gateway or GitHub. BYOK keys are stored only as AES-GCM ciphertext in local IndexedDB and require a user-created passphrase to unlock; the key is decrypted in browser memory only while unlocked.
- Chat sends only the current question after a visible checkbox confirmation. It does not send files, prior assistant messages or a transcript.
- Documents and image pixels are read and processed in the browser. The workspace contains no upload route.
- The website builder escapes user-provided text and uses a sandboxed iframe with no script permission.
- Local color-theme preference is the only workspace value stored in localStorage. Encrypted provider-vault data is stored separately in IndexedDB; it is not synchronized.
- The page is marked \`noindex,nofollow\` while it remains an experimental workspace.

## Release and acceptance status — 2026-12-12

- The static workspace route, stylesheet, script and provider-vault core are included in the Pages publication asset allowlist. The deployed bytes for the prior mainline source `0fb25c1` were checked against the repository with the successful Quality/Pages run [48976142720](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/48976142720).
- The current service-worker cache is **v89** (source: `sw.js`; the repository test asserts this cache version). Older version references in this document have been reconciled to v89.
- Static publication is separate from product acceptance. The BYOK integrations remain experimental browser-direct calls; AI image/video/music generation, consumer accounts, cloud sync, remote agent execution and microphone input remain disconnected as described above.
- The HUB public-query relay is merged in source, but the latest recorded Production Worker annotation does not contain its module or updated Gateway entry point, and migration 0010 is not present in the last recorded Production D1 ledger. The Workspace must not claim a live Production HUB connection; see [the release checkpoint](./RELEASE_STATUS.md).
- This route remains experimental and `noindex,nofollow`. Direct browser/device acceptance and any future connected-service acceptance remain separate from the verified static Pages deployment.

## Personal provider vault limitations

- The vault supports Gemini, Groq and OpenRouter through fixed HTTPS endpoints. Users supply their own model IDs and keys.
- Gemini uses the Interactions REST API with the `x-goog-api-key` header, parses the REST `steps[].content[].text` response shape, and sends `store:false` so each request is stateless. Groq and OpenRouter use their OpenAI-compatible Chat Completions endpoints and bearer authentication.
- Keys are encrypted with AES-GCM-256; a PBKDF2-SHA256-derived non-extractable key uses 310,000 iterations. The vault auto-locks after 10 minutes of inactivity and on page exit.
- Only encrypted ciphertext, salt, IV, KDF metadata and update timestamp are stored in IndexedDB. No key is placed in localStorage, HTML, URL, source control, or project Gateway requests.
- This remains client-side code. Encryption at rest does not prevent malicious same-origin JavaScript, browser extensions, malware, or an unlocked-browser compromise from reading a key. This mode is experimental and not a production credential vault.
- Each provider prompt, connection test and model-comparison request is sent directly to the chosen provider. Provider usage limits, pricing, retention and terms apply. Browser CORS may prevent a provider from accepting direct web requests.
- The model comparison sends the same prompt to two providers in parallel and consumes usage on both.
- OpenAI's official API key guidance explicitly advises against browser/mobile API-key use; an OpenAI integration is deferred until the site has user authentication and a server-side, per-user secret vault.

## Local Workspace Studio additions

- **Prompt Studio:** six starter prompts across learning, engineering, writing, research and planning; custom prompts can be created, edited, searched, categorized, copied, inserted into chat, exported as versioned JSON and imported with schema and size validation.
- **Local session shelf:** conversations are saved only after an explicit user action, can be restored, exported as Markdown, or deleted individually/all at once. The limit is 20 sessions and 40 messages per session.
- **Command palette:** keyboard shortcut `Ctrl/⌘ + K`, searchable navigation and quick actions, arrow-key navigation, Enter to execute, Escape to close.
- Prompt templates and saved session contents use versioned browser-local storage keys. They are not encrypted or synchronized. The Privacy Notice states this explicitly; users should not store secrets in saved sessions on shared devices.
- The new route has a dedicated graphite/slate-violet design stylesheet and is included in the offline shell as **Service Worker v89**. The Prompt Studio and session tools run locally without introducing new external API calls.
- UI data is created with DOM text nodes/textContent; imported prompt text is not interpreted as HTML. Prompts are capped at 60, imports at 100 KiB, sessions at 20, and each session at 40 messages.
