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

## Remaining acceptance checklist
- [ ] Published-content storage, stable public slugs, revisions and explicit draft → review → approved → published transitions.
- [ ] Server-side content API with authorization, audit history and safe public rendering.
- [ ] Search across published content, categories and a shared online index.
- [ ] Tool registry integration and verified capability-state labels.
- [ ] Platform adapters documented, least-privilege scopes and secret storage.
- [ ] Platform adapters documented, least-privilege scopes and secret storage.
- [ ] Explicit preview and confirmation before external publication.
- [ ] No production publishing or account connection in this checklist PR.
