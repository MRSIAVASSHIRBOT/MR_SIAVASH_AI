# Phase A13 — Static page payload budgets

Status: active source-size and compression-regression guard.

## What CI measures

The quality workflow measures representative first-party entry pages:

- Home: `index.html`
- Agent interface: `agent.html`
- Tools: `tools.html`
- Content: `content.html`
- JSON Workbench: `json-workbench.html`
- AI Workspace: `ai-workspace.html`
- Academy: `academy.html`
- Python course: `python.html`

For each page, the check counts the HTML document, linked local JavaScript and stylesheets, literal JavaScript imports, runtime-created script/style URLs, literal same-origin `fetch()` requests that point to file-like assets, CSS `@import` references, and local CSS `url(...)` assets. Browser-relative runtime URLs are resolved from the document URL; module imports and CSS dependencies are resolved from their source file. API routes without a static-file extension, external CDN resources, and non-literal dynamic references are intentionally outside this first-party measurement. Shared files are counted once per page.

CI reports two deterministic measurements:

1. **Raw source bytes:** sum of the uncompressed first-party files.
2. **Gzip bytes:** sum of each first-party file compressed independently with Node's built-in gzip implementation at level 9. This is a conservative, reproducible compression proxy, not a claim about the exact content encoding selected by the hosting CDN.

| Page | Raw ceiling | Gzip ceiling |
| --- | ---: | ---: |
| Home | 100,000 bytes | 40,000 bytes |
| Agent interface | 100,000 bytes | 40,000 bytes |
| Tools | 100,000 bytes | 40,000 bytes |
| Content | 100,000 bytes | 40,000 bytes |
| JSON Workbench | 100,000 bytes | 40,000 bytes |
| AI Workspace | 225,000 bytes | 110,000 bytes |
| Academy | 450,000 bytes | 220,000 bytes |
| Python course | 330,000 bytes | 160,000 bytes |

The AI Workspace raw ceiling was recalibrated after the dependency graph began counting literal runtime-loaded JSON and other assets that were previously omitted; the measured complete graph is approximately 216,000 raw bytes. The raw ceilings keep source growth bounded; gzip ceilings provide a separate compression-aware regression check. The ceilings are explicit engineering guardrails, not performance scores. A page must pass both limits, and missing first-party assets fail the check.

## What this does not claim

This is not a Lighthouse run or a measurement of actual network transfer, CDN compression, cache hit rate, Core Web Vitals, LCP, INP, CLS, or real-device performance. It does not prove that a page feels fast. It is a deterministic source-level and compression-proxy check that makes asset regressions visible before publication.

## Validation and rollback

Unit tests cover recursive local imports, CSS dependencies, external-resource exclusion, missing assets, raw budget failures, and compressed budget failures. The GitHub Pages artifact/deploy jobs remain restricted to eligible main-branch push or manual events; pull-request checks do not publish the site.

Rollback: revert the guard, tests, workflow step, and this document. No runtime service, schema, secret, or deployment configuration is changed.
