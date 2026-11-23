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

## Server-backed publishing implementation (this candidate PR)

- [x] Additive D1 migration 0008 for content entries, immutable revision snapshots and append-only editorial audit events.
- [x] Public APIs list and return only published entries; list responses omit article bodies and detail responses return plain text.
- [x] Access-protected admin APIs for content listing, draft creation, version-checked edits, state transitions, revision history and metadata-only audit events.
- [x] Enforced editorial state machine: draft → review → approved → published → archived, with explicit confirmation before publishing.
- [x] Reject stale versions, invalid slugs, unsupported content types, unexpected fields, oversized content, excessive tags and non-HTTPS references.
- [x] Admin UI exposes content editing and the immutable revision history; published/archived content is not editable in place.
- [x] Public Persian content library supports search/type filtering and renders all body content via text nodes, not executable HTML.
- [x] OpenAPI and contract validator include public content and Access-protected editorial routes.
- [x] Regression tests have been added for API visibility, Access, state transitions, validation, revisions and audit; execution is pending the requested full CI stage.

**Release boundary:** These changes are source-only. Migration 0008 has not been applied to Preview or Production, and the Worker has not been deployed. PR #292 requires migration 0008 and its tables in the read-only Production preflight and in Preview schema verification. Preview acceptance and any Production release remain separately gated.

## Verification status

The merged A5 source passed exact-head Gateway CI, Workflow Security Audit and Quality/Pages checks. The mainline Quality run verified 419/419 repository tests, isolated D1 migration validation, Academy Chromium E2E, and the WCAG/responsive browser audit. GitHub Pages deployment verified 25 public assets against main commit `e9127c341cca1d05add53e0d88a9fb6fab6a46db` (Quality run [45171666354](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/45171666354)). Service Worker cache v71 includes the Tools route and assets.

## Remaining acceptance checklist
- [ ] Run exact-head Gateway CI, Quality/Pages, OpenAPI, D1 migration, browser/accessibility and workflow-security checks after the implementation PRs are open.
- [ ] Apply migration 0008 only through the isolated Preview release workflow; verify the migration ledger and all three content tables before Worker deployment.
- [ ] Complete authenticated Preview acceptance for draft creation, revision history, state transitions, published-only reads, audit events and safe public rendering.
- [ ] Obtain explicit owner approval before applying migration 0008 to Production or deploying the Worker there.
- [ ] Feed published content into the shared search index if cross-page indexing is required, without exposing unpublished drafts.
- [ ] Integrate a curated Tool Registry and verify capability labels against actual functionality.
- [ ] Keep Telegram, Instagram and YouTube adapters disabled until approved API scopes, server-side secrets, consent and error handling are reviewed.
- [ ] Require preview and explicit confirmation before external publication.
