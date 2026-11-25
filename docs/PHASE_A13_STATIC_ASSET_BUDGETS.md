# Phase A13 — Static page payload budgets

Status: partial performance-regression guard.

## What CI measures

The quality workflow measures the uncompressed first-party payload for six representative entry pages:

- Home: `index.html`
- Tools: `tools.html`
- Content: `content.html`
- JSON Workbench: `json-workbench.html`
- Academy: `academy.html`
- Python course: `python.html`

For each page, the check counts the HTML document, linked local JavaScript and stylesheets, literal static/dynamic JavaScript imports, CSS `@import` references, and local CSS `url(...)` assets. Shared files are counted once per page. External CDN resources and non-literal dynamic imports are intentionally outside this first-party measurement.

The current limits are conservative regression ceilings, not claims about actual transfer size:

| Page | Uncompressed budget |
| --- | ---: |
| Home | 42,000 bytes |
| Tools | 41,000 bytes |
| Content | 43,000 bytes |
| JSON Workbench | 44,000 bytes |
| Academy | 450,000 bytes |
| Python course | 330,000 bytes |

The guard fails CI if a linked first-party asset is missing or the page's measured payload exceeds its ceiling. It prints only filenames and byte counts; it does not read user data or access the network.

## What this does not claim

This is not a Lighthouse run or a measurement of Core Web Vitals, LCP, INP, CLS, network compression, cache hit rate, or real-device performance. It does not prove that a page feels fast. It is a deterministic source-level budget that makes large asset regressions visible before a main-branch publication.

## Validation and rollback

Unit tests cover recursive local imports, CSS dependencies, external-resource exclusion, missing assets, and budget failures. The GitHub Pages artifact/deploy jobs remain restricted to eligible main-branch push or manual events; pull-request checks do not publish the site.

Rollback: revert the guard, tests, workflow step, and this document. No runtime service, schema, secret, or deployment configuration is changed.
