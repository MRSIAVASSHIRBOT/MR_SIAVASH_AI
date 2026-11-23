# Phase A5 — Content & Tools delivery contract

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
Telegram, Instagram and YouTube must be separate adapters with documented scopes, quotas, consent and failure handling. No scraping, credential sharing, or automated publishing without an explicit review/confirmation flow. Never put API tokens in static frontend files or localStorage.

## Current candidate implementation

- [x] Typed local draft records for lessons, articles, research notes, project showcases and tool guides.
- [x] Runtime validation with bounded titles, summaries, content, rubrics, tags and HTTPS references.
- [x] Text-node preview; untrusted draft markup is never executed as HTML.
- [x] Draft/review/approved metadata states, with explicit disclosure that approval is not publication.
- [x] Persian-aware search across title, summary, body, exercise and tags, plus content-type and status filters.
- [x] Bounded JSON v1/v2 import/export; malformed or over-capacity imports are rejected rather than silently truncated.
- [x] Browser-local storage with a 100-draft cap and explicit status messaging when persistence fails.

## Server-backed publishing in this candidate branch

- [x] Additive D1 migration 0008 for editorial entries, versioned revisions and immutable metadata-only audit events.
- [x] Public content listing and detail APIs expose published entries only; list responses omit body text.
- [x] Access-protected admin APIs for listing, draft creation, version-checked editing, state changes, revisions and content audit.
- [x] Explicit state machine with publish confirmation; published and archived content cannot be edited in place.
- [x] Strict slug/type/size/tag/HTTPS-reference validation and a 64 KiB JSON envelope.
- [x] Public Persian content-library page with search/type filters; body is inserted as plain text only.
- [x] OpenAPI contract and validator cover public and Access-protected editorial routes.
- [x] Regression tests cover publication visibility, Access control, state transitions, history, audit, validation and text-only rendering.

**Release boundary:** These are source changes only. The Worker is not deployed by this PR and the D1 migration is not applied to a live database. A6's read-only preflight must require migration 0008 and its three tables before deployment. Preview migration/deploy and Production release remain separate gated actions.

## Tools directory in this candidate branch

- [x] Public Persian-first Tools page with bounded search and category filters for learning, creation, AI and defensive-security learning.
- [x] Availability labels distinguish browser-local, public, consent-gated online and educational capabilities.
- [x] Homepage and Projects links, sitemap entry, exact Pages asset manifest and Service Worker v71 shell integration.
- [x] Dedicated HTML/CSS/JavaScript, directory regression tests and inclusion in the multi-route Accessibility/Responsive smoke audit.
- [x] Social destinations are shown as links only; no account connection or publishing API is claimed.

## Remaining acceptance checklist
- [ ] Run exact-head Gateway, repository, OpenAPI, migration and browser/accessibility checks after all phase PRs are open.
- [ ] Deploy the additive migration and Worker to isolated Preview, then verify Access, published-only listing, public rendering, revision history and audit events.
- [ ] Obtain owner approval before applying migration 0008 or deploying the Worker to Production.
- [ ] Add a shared search-index integration if the separate published library must feed the local site search without exposing drafts.
- [ ] Integrate a curated Tool Registry and verify capability-state labels against actual implementation.
- [ ] Keep Telegram, Instagram and YouTube adapters disabled until approved API scopes, server-side secret storage, consent and failure handling are separately reviewed.
- [ ] Require explicit preview and confirmation before external publication.
