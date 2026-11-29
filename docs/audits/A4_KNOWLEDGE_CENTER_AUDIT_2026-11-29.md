# A4 Documentation & Knowledge Center Audit — 2026-11-29

- **Expanded phase:** A4 — Documentation & Knowledge Center
- **Audit baseline:** `main` at `bcd5549c40b29f968ec73b657e8326cca28f2ae3`
- **Phase posture:** PARTIALLY IMPLEMENTED / CONTENT GOVERNANCE AND DISCOVERABILITY OPEN
- **Audit type:** Read-only content, route, search and contract review

## 1. Existing implementation

The public Knowledge Center (`knowledge.html`) contains six Persian-language articles across learning, programming, AI and security. It provides a search input, category filters, result count, expandable article bodies and an empty state. Content is currently embedded in the static HTML, so the basic reading experience does not depend on the Gateway.

The site also contains:
- `learn.html` for structured learning paths and browser-local progress;
- `academy.html` for six courses and thirty structured chapters, with guides, practice, assessments, capstone checklists and local progress/backup;
- `content.html` for the separate server-backed editorial library, with search, type filters, pagination and content detail routes;
- `search-index.json` and the site search integration for discovering pages, courses and lessons;
- a sitemap with the principal knowledge and learning routes.

The platform contract requires untrusted content to be bounded and rendered safely. The editorial client uses GET requests without credentials, bounded query and slug inputs, creates DOM elements, renders content with `textContent`, limits tags and references, and only links to HTTPS references without embedded credentials.

## 2. Critical product distinction

The static Knowledge Center, local learning paths, Academy and server-backed editorial CMS are separate content surfaces:

- Static Knowledge Center: public articles shipped with the site.
- Learning paths and Academy: educational exercises and locally stored learner progress; no learner cloud account is implied.
- Editorial CMS: server-backed published content through the public Gateway API.
- Private Hub knowledge: not exposed through the public site.

A4 must document these surfaces as one coherent information architecture without pretending they share one storage system or identity boundary.

## 3. Existing quality evidence

The Academy regression suite checks six courses and thirty chapters, structured lesson guides, assessments, safe text rendering, browser-local progress, backup parsing, accessibility states, search integration and offline shell registration. The repository-wide site suite covers metadata, route/navigation invariants, search, module registry validation, OpenAPI and platform contracts.

These source-level tests are useful, but this audit does not claim that every editorial API record is factually reviewed, that all external references remain current, or that content freshness and source provenance are automatically enforced.

## 4. Gaps

### A4-G1 — No unified content governance contract

The static Knowledge Center, Academy lessons, search index and server-backed editorial CMS do not yet have one concise governance policy defining owner, audience, content type, review cadence, status, source requirements, revision history and archival behavior.

### A4-G2 — Source and citation requirements

Technical claims and tutorials need explicit source provenance, tested version context, last-reviewed date and a correction path. The current six static articles are introductory content and do not constitute a fully sourced technical reference library.

### A4-G3 — Search coverage and synchronization

The search index includes pages and Academy content, but the audit does not establish a single automated contract ensuring that every published CMS article, static article and course lesson is indexed consistently, nor that deleted/archived content is removed from search snapshots.

### A4-G4 — Content quality lifecycle

The CMS can list and display published content, but the public-facing audit does not establish a complete editorial lifecycle for draft, review, scheduled publication, correction, archive and deletion, including author attribution and revision history.

### A4-G5 — Localization and accessibility governance

Persian RTL content is the primary surface. A future multilingual expansion needs locale metadata, direction-aware layouts, language-specific search behavior and accessibility review. Existing page-level accessibility checks do not prove that all article structures and long code samples are equally usable.

### A4-G6 — Offline and stale content semantics

The static shell is cached for offline use, while CMS requests are network-dependent and use `no-store`. The UI should clearly distinguish offline cached static guidance from unavailable live editorial content and must not silently present stale CMS data as current.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Static Persian Knowledge Center | MET |
| Search and category filtering on static articles | MET |
| Structured learning paths and Academy | MET |
| Server-backed editorial library UI | MET, subject to live API acceptance |
| Safe plain-text rendering and bounded external references | MET IN INSPECTED CLIENT |
| Unified content governance and ownership policy | OPEN |
| Required source/review metadata for technical claims | PARTIAL |
| Static/CMS/Academy search-index parity | OPEN |
| Editorial revision, archive and correction lifecycle | NEEDS VERIFICATION |
| Offline versus live-content state communication | PARTIAL |
| Multilingual content metadata and RTL/LTR acceptance | OPEN |

## 6. Next work

1. Publish a content governance policy and a shared content metadata schema.
2. Require source references, owner/editor, status, locale, published/updated/reviewed timestamps and version context for technical articles.
3. Add search-index generation/validation that covers static articles, Academy lessons and published CMS records without exposing private or draft content.
4. Add lifecycle tests for draft, publish, update, archive and removal using the existing authorized editorial workflow.
5. Add explicit offline/error states for CMS content and document that static knowledge and local progress do not imply cloud accounts.
6. Add periodic stale-reference and broken-link checks with an allowlist and review workflow.

## 7. Decision

**A4 is partially implemented.** The user-facing knowledge and learning surfaces are substantial, but governance, source freshness, cross-surface indexing and editorial lifecycle evidence need formalization before the phase can be closed.

This audit was read-only. No CMS record, publication status, D1 database, content, credentials, Gateway configuration or production service was changed.
