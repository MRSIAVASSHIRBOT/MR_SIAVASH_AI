# AI Workspace — implementation status

**Product:** \`MR_SIAVASH_AI\`  
**Date:** 2026-12-01  
**Delivery state:** implemented on the open design branch; CI and publication are pending. This document does not claim that the route is live on the public domain.

## Product surface

The new \`ai-workspace.html\` route provides a Persian RTL workspace with a responsive side navigation and the categories shown in the Avesta AI reference:

- General: home, site assistant, voice output, account status and smart search.
- Content: text generation, document helper, image generation, local image editor, video generation and image animation.
- Audio: music generation, songwriting assistant, text-to-speech, song identification and music search/playback.
- Development: a local website builder and links to the existing developer tools.

Unavailable capabilities remain visible in the navigation but route to an explicit not-connected explanation. The UI does not claim that a menu item is a working backend.

## Working in this revision

The page registers the existing Service Worker on secure origins. The offline shell is advanced to **v82** and pre-caches the Workspace HTML/CSS/JS plus its same-origin search index; the navigation document is cached for later offline entry. Gateway chat remains online-only.

| Capability | Implementation | Boundary |
|---|---|---|
| Site chat | Existing Cloudflare Gateway assistant | Only verified public site knowledge; current question only; explicit per-question consent; no stored conversation |
| Smart search | Local \`search-index.json\` index | Same-origin, bounded download and validated result links |
| Document helper | Browser File API | TXT, MD, CSV and JSON up to 1 MiB; no upload; no PDF/Office extraction |
| Image editor | Browser ImageBitmap and Canvas | Rotate 90 degrees and download PNG; PNG/JPEG/WebP up to 6 MiB and 20 megapixels; no AI editing |
| Voice output | Browser Speech Synthesis | Depends on installed device voices; no server TTS; no microphone input |
| Website builder | Escaped static HTML template and sandboxed preview | Local preview/download only; no AI generation, script execution or hosting |
| Developer tools | Links to current Tools, JSON Workbench, Academy and Projects routes | Does not run arbitrary code |

## Not connected

Consumer account registration/login, password recovery, cloud profile, cross-device synchronization, durable private chat history, general-purpose text generation, AI image generation/editing, video generation, image animation, music generation, songwriting model, audio/video song identification, music catalog and streaming, microphone speech recognition, and remote agent execution remain unimplemented.

The existing administrator Cloudflare Access boundary is not reused for consumer accounts. The public Gateway is not granted new origins or broader permissions for this UI.

## Data handling

- No account password, provider key or long-lived token is requested by the client.
- Chat sends only the current question after a visible checkbox confirmation. It does not send files, prior assistant messages or a transcript.
- Documents and image pixels are read and processed in the browser. The workspace contains no upload route.
- The website builder escapes user-provided text and uses a sandboxed iframe with no script permission.
- Local color-theme preference is the only workspace value stored in localStorage.
- The page is marked \`noindex,nofollow\` while it remains an experimental workspace.

## Release gate

1. Run syntax, repository and Chromium accessibility/responsive tests, including the new workspace route.
2. Resolve any CI regressions before merging.
3. Verify the public GitHub Pages bytes after merge.
4. Production deployment is a separate step. No merge or deployment is performed by this change.
