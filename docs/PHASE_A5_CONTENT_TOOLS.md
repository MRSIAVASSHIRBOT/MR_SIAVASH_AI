# Content Tools and Editorial CMS — legacy local phase label

> **Phase taxonomy clarification (2026-11-28):** This filename/title preserves an earlier Website-local A5 label; it is not the canonical compact A5 phase. The canonical compact A5 is Public assistant UX and A6 is Secure public Gateway. This document describes the Website content-tools/editorial workstream, which maps primarily to compact A9 (content authoring/editorial workflow) and A10 (public tools), and expanded A13/A14. Keep this path for link compatibility; use canonical IDs in portfolio reporting.

## Scope
- Content publishing and review workflow for educational content, articles, research notes, project showcases and tool descriptions.
- Taxonomy, bounded search and discoverability.
- Tool directory that clearly distinguishes local/browser tools, online services, previews and planned capabilities.
- Educational defensive cybersecurity content only; no real-world targeting or exploitation workflows.
- External social-platform integrations are opt-in and must use approved platform APIs, server-side secrets, scoped permissions, and explicit user confirmation before publication.

## Content metadata contract
Each content item should carry a stable ID, title, slug, content type, summary, locale, tags, publication status, created/updated timestamps, canonical URL (when published), and review/evidence notes. Validate all imported or submitted content; render untrusted content safely without arbitrary HTML execution.

## Publishing states
Draft → Review → Approved → Published → Archived. Publishing and external distribution are explicit actions; draft edits do not publish automatically. Maintain revision history and author-visible status.

## Tool registry requirements
- Stable IDs and categories; bounded description and documentation links.
- Capability state: local, available, preview, planned, unavailable.
- Avoid claims of active integration without verified implementation.
- Search must be bounded, accessible, and resilient to malformed data.

## External integrations
Telegram, Instagram and YouTube must be separate adapters with documented scopes, quotas, consent and failure handling. In this ecosystem, HUB owns the social publishing adapters; Website A5 owns editorial content and public reads only. No scraping, credential sharing, or automated publishing without an explicit review/confirmation flow. Never put API tokens in static frontend files or localStorage.

## Server-backed editorial API — merged main implementation

The A5 content API and schema are merged on main. This website CMS owns editorial records and public published-content reads; the HUB owns actual social publishing adapters. This site does not claim direct Instagram, Telegram or YouTube account connection or publishing.


- [x] Migration 0008 defines validated content entries, append-only revision snapshots and metadata-only admin content audit.
- [x] Public `GET /v1/content` and `GET /v1/content/:slug` expose only rows whose status is `published`; list results omit the body.
- [x] Access-protected `GET/POST /v1/admin/content` lists the editorial queue and creates draft-only entries.
- [x] Access-protected `GET/PATCH /v1/admin/content/:id` applies bounded validation, optimistic version checks and an explicit review/approval/publication workflow.
- [x] Access-protected revision history and paginated metadata-only content audit endpoints are added.
- [x] Each create/edit/status transition writes content, a snapshot revision and an audit event in one D1 batch.
- [x] Readiness checks table existence via `sqlite_master`, so empty but correctly migrated tables do not cause false not-ready results.
- [x] Access-protected `/admin` includes the editorial form, queue search/filter/pagination, revision history, explicit review/approval/publication/archive workflow, publish confirmations and metadata-only content audit. Content is handled as plain text; no arbitrary HTML renderer is enabled.
- [ ] Apply and verify migrations 0008 (content publishing) and 0009 (privacy-safe analytics required by current Gateway readiness) in isolated Preview, then complete the manual Preview release/SSE acceptance.
- [ ] Implement platform-specific social publishing adapters only after API scopes, OAuth, revocation and consent reviews.

## Merged Content Studio implementation

- [x] Typed local draft records for lessons, articles, research notes, project showcases and tool guides.
- [x] Runtime validation with bounded titles, summaries, content, rubrics, tags and HTTPS references.
- [x] Text-node preview; untrusted draft markup is never executed as HTML.
- [x] Draft/review/approved metadata states, with explicit disclosure that approval is not publication.
- [x] Persian-aware search across title, summary, body, exercise and tags, plus content-type and status filters.
- [x] Bounded JSON v1/v2 import/export; malformed or over-capacity imports are rejected rather than silently truncated.
- [x] Browser-local storage with a 100-draft cap and explicit status messaging when persistence fails.

## Merged Tools directory

- [x] Public Persian-first Tools page with bounded search and category filters for learning, creation, AI and defensive-security learning.
- [x] Availability labels distinguish browser-local, public, consent-gated online and educational capabilities.
- [x] Homepage and Projects links, sitemap entry, exact Pages asset manifest and Service Worker v71 shell integration.
- [x] Dedicated HTML/CSS/JavaScript, directory regression tests and inclusion in the multi-route Accessibility/Responsive smoke audit.
- [x] Social destinations are shown as links only; no account connection or publishing API is claimed.

## Verification status

The current main source checkpoint is `a7779be28e01a711fb82c66c496b02772087dd37` (2026-11-28). All 9 exact-head Actions check-runs completed successfully, including Gateway CI, static-site/Pages deployment, Preview API smoke, Gateway health/admin/CORS smoke, Workflow Security Audit and Scorecard. The earlier 419/419 test count and 25-asset Pages verification belong to the historical `e9127c3` checkpoint; they are not presented as current-run test counts. A5 source is merged, but Preview D1 migration and manual Preview/SSE acceptance remain outstanding.

## Remaining acceptance checklist
- [x] Published-content storage, stable public slugs, revisions and explicit draft → review → approved → published transitions in the candidate API.
- [x] Server-side content API with Access authorization, audit history and public-only read filtering.
- [x] Access-protected `/admin` editorial UI and safe text-only content handling are implemented; the public library renders bodies with `textContent` rather than interpreting untrusted HTML.
- [ ] Search across published content, categories and a shared online index.
- [ ] Tool registry integration and verified capability-state labels.
- [ ] Platform adapters implemented with least-privilege scopes and server-side secret storage.
- [ ] Explicit preview and confirmation before external publication.
- [ ] No production publishing or account connection in this checklist PR.
