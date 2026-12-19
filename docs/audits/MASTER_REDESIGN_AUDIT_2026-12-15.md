# MR_SIAVASH_AI Master Product Transformation — Evidence Baseline
## Audit checkpoint: 2026-12-15

- Repository: `MRSIAVASSHIRBOT/MR_SIAVASH_AI`
- Audited source branch: `main`
- Exact source baseline: `48d33a2d6a17eb3a1bc75c242bc843685dd40ac2`
- Published site: `https://mrsiavasshirbot.github.io/MR_SIAVASH_AI/`
- Scope completed in this checkpoint: repository and route inventory, PR/change-conflict discovery, source inspection of core theme/navigation/content/workspace modules, read-only rendered inspection of the 25-route browser manifest, public content API read, and exact-head GitHub Actions/deployment evidence.
- Audit posture: **DISCOVERY + INITIAL PRODUCT/EDITORIAL AUDIT — NOT A FULL INTERACTIVE BROWSER OR PRODUCTION SIGN-OFF**
- No application files on `main`, user data, secrets, Gateway configuration, database migrations, or production settings were changed during discovery.

## 1. Repository and release state

- Default branch: `main`; repository is public.
- Exact main head: `48d33a2d6a17eb3a1bc75c242bc843685dd40ac2`, commit dated 2026-12-14.
- Three open PRs were present during this audit:
  - #390 — `docs(audit): establish MR_SIAVASH_AI master redesign baseline`, draft, one audit-document file, mergeable at the time checked.
  - #382 — `Align navigation and sitemap with user journeys`, 31 changed files; GitHub reported `mergeable_state=dirty`.
  - #379 — `Fix mobile header, grouped navigation and theme popover`, 31 changed files; GitHub reported `mergeable_state=dirty`.
- PRs #382 and #379 both target an older base SHA (`ef81c5c9cba3df963970e997d321dec5a2cff0a5`) rather than the current main head. They overlap on navigation and shared theme/shell files. They have no recorded review submissions or inline review threads in the queried review collections. **Do not overwrite or blindly merge their changes.** Reconcile or close/rebase them deliberately before integrating overlapping navigation/theme changes.
- Six exact-head GitHub Actions runs were completed successfully for `48d33a2...`: OpenSSF Scorecard, Cloudflare Gateway Runtime Smoke, Gateway CI, Workflow Security Audit, Cloudflare Gateway Preview Runtime Smoke, and Quality checks / GitHub Pages deployment.
- The exact-head Pages workflow (#1875, run 49406229368) completed three successful jobs: syntax/structure and quality checks; Pages artifact preparation; static-site deployment. Its final step verified published static assets against the exact source commit.
- The quality job included repository tests, D1 migration tests in isolated SQLite, synthetic backup rehearsal, Academy Chromium acceptance, and the 25-route site accessibility/responsive smoke audit.
- This is strong CI and publication evidence for the audited commit. It is not evidence that every user journey, third-party integration, identity feature, or local runtime is production-ready.

## 2. Route inventory and live inspection coverage

The Playwright/axe route manifest in `scripts/site-accessibility-e2e.cjs` contains 25 routes:

1. `index.html`
2. `site-map.html`
3. `agent.html`
4. `identity.html`
5. `learn.html`
6. `projects.html`
7. `research.html`
8. `ai-engineering.html`
9. `software-engineering.html`
10. `cybersecurity.html`
11. `lab.html`
12. `knowledge.html`
13. `contact.html`
14. `404.html`
15. `studio.html`
16. `academy.html`
17. `python.html`
18. `privacy.html`
19. `tools.html`
20. `json-workbench.html`
21. `content.html`
22. `ai-workspace.html`
23. `legacy-app.html`
24. `academy-content-studio.html`
25. `subtitle-studio.html`

- Read-only rendered-page extraction was run across all 25 manifest routes in batches. The fetches returned rendered page content without per-route extraction errors.
- The rendered content and primary links were reviewed for the homepage, learning, Academy/Python, projects, research, lab, AI Workspace, software engineering, AI engineering, cybersecurity, digital identity, knowledge, content library, contact, tools, UAI, privacy, JSON workbench, 404, legacy app, local content studio, and subtitle studio.
- This confirms route reachability to the page reader and provides editorial/source evidence. It does **not** substitute for opening every page in an interactive browser, testing every control, measuring actual viewport rendering, checking a live browser console/network waterfall, or testing on physical devices. Those acceptance activities remain pending.
- `sitemap.xml` currently contains 21 URLs while the browser manifest contains 25. The 4 omitted routes include intentional candidates such as the 404 and legacy page, as well as AI Workspace and local content studio. This difference requires an explicit indexability/product decision per route; do not automatically add every test route to the public sitemap.
- The rendered 404 route has a useful recovery path to home and learning. The agent route documents a public, read-only UAI contract. The JSON workbench clearly describes browser-local processing and input bounds. Subtitle Studio describes local file handling and bounded import/preview behavior.

## 3. Product capabilities and truthful boundaries observed

- Python course: 12 Persian lessons and 12 practical exercises, with example output and browser-local progress. The site explicitly does not execute arbitrary Python; learners run examples in their own Python 3 environment. Preserve that boundary.
- Academy: six learning paths and 30 chapters across web foundations, JavaScript, Git/GitHub, Linux and defensive security, with local progress and a sandboxed JavaScript practice iframe. Its own warning states that the iframe is not a hardened server-side sandbox and does not guarantee hardware resource limits. Preserve and make the limitation conspicuous.
- AI Workspace: guest/local-first experience with explicit distinction between active, local, consent-gated online, and not-yet-connected capabilities. Source code marks general text/image/video/music generation and several other media functions as planned/unconnected. Do not present them as active tools.
- Provider credentials: the public page/source describes browser-side vault encryption and direct provider calls; this must remain framed as protection against casual storage exposure, not immunity from a compromised device, malicious extension, or vulnerable page.
- Identity: the README and source documentation say consumer accounts, cloud sync, private profiles and authenticated workspace persistence are not live user features. Do not imply that a public profile page is a private account system.
- UAI: public read-only discovery only; no actions or tool execution.
- Content publishing: Academy Content Studio is a browser-local authoring/review workspace. Approval labels are not publication; real publication passes through controlled repository/PR/deploy workflow.
- Gateway/Hub: the public project pages explicitly distinguish public snapshots from live local Hub/Agent health. Do not surface private Hub memory, files, tasks, conversations, approvals, credentials or device capabilities through this public site.

## 4. Existing design and theme architecture

- `assets/css/public-design-system.css` provides the shared public shell, palette, typography, focus treatment and navigation primitives.
- `assets/css/site-wide-rebuild.css` adds a shared visual layer across many public/product routes; its brand accent is turquoise/cyan (`#56d9d2`).
- `assets/css/design-tokens.css` defines semantic aliases, typography, spacing, shape, elevation, focus and motion tokens, but adoption is explicitly incremental.
- `assets/css/visual-themes.css` currently defines explicit overrides for `boy` and `girl`; the default `classic` palette inherits the base shell.
- `assets/js/visual-themes.js` exposes only three selectable choices: `classic`, `boy`, and `girl`. There is no separately selectable neutral family and no explicit brand-turquoise family.
- `assets/js/main.js` initializes stored palette and light/dark mode and lazy-loads the theme chooser. Default theme-color values in `main.js` differ from the actual default public-shell canvas values declared in CSS/HTML metadata.
- `python.html` intentionally uses a separate `python-course.css` design system with its own tokens and mode control. It currently does not inherit the public palette-family implementation. Do not flatten its course-specific composition to force a shared stylesheet.
- Studio, Academy, Workspace, subtitle tooling and other specialized route families retain their own component layers. Preserve their information architecture and storage/feature contracts while adding explicit token adapters.
- Four requested families × two modes remain a target, not an implemented state.

### Confirmed design-system gaps

| ID | Severity | Finding | Source evidence | Required direction |
|---|---|---|---|---|
| DS-01 | High | Only three selectable palette families exist, not four. | Theme chooser exposes `classic`, `boy`, `girl`. | Define brand, feminine, masculine and neutral as explicit families; keep light/dark orthogonal. |
| DS-02 | High | Turquoise is present in some route layers but not the sole canonical semantic accent. | `site-wide-rebuild.css` uses `--site-accent: #56d9d2`; shell layers still expose a separate legacy `--accent`. | Add canonical semantic roles and route-family adapters; avoid blanket replacement of component-owned tokens. |
| DS-03 | Medium | Browser chrome theme-color defaults do not consistently match the actual shell canvas. | `main.js` classic values differ from `index.html` metadata and CSS base tokens. | Derive browser chrome color from the active family/mode contract and test all eight combinations. |
| DS-04 | High | The standalone Python course is outside the site-wide family contract. | Its isolated `python-course.css` variables and stylesheet stack. | Implement a Python-specific adapter for all families/modes without changing course behavior or progress storage. |
| DS-05 | Medium | Semantic token adoption is incremental across independently owned route-family stylesheets. | `docs/DESIGN_SYSTEM.md` and source token declarations. | Maintain an ownership map; migrate family by family with computed-style and regression evidence. |
| DS-06 | Medium | Existing axe/overflow/browser smoke checks are not pixel-based visual regression. | Current browser audit performs axe, semantics, selected interactions and overflow checks; no visual snapshot baseline is defined there. | Add focused visual snapshots for representative route × theme × viewport combinations, plus manual review. |

## 5. Initial live editorial and product findings

The following findings are supported by the live rendered content and/or the exact source files. They are initial, scoped findings—not a claim that every route has been fully reviewed at sentence level.

| ID | Severity | Route / area | Observed behavior | Root cause / evidence | Proposed direction |
|---|---|---|---|---|---|
| ED-01 | High | Public content library | The public library currently returns zero published items. | A read-only request to `/v1/content?limit=30` returned `items: []`, `count: 0`, `has_more: false`. The client correctly renders an empty state. | Publish a small, reviewed, source-backed initial collection before promoting this as a return-visit destination. Do not fabricate articles or mislabel drafts as published. |
| ED-02 | High | AI Engineering, Software Engineering, Cybersecurity | Three distinct disciplines use nearly the same short sequence: page intro, focus-area card, status/about panel and the same three cross-navigation cards. | The three HTML files contain essentially identical page-level composition and the same closing project/learning/knowledge card grid; content is short orientation text rather than discipline-specific learning material. | Give each route a distinct editorial structure: model lifecycle/evaluation; software lifecycle/architecture/testing; threat modeling/defensive controls respectively. |
| ED-03 | High | Research | The live page describes topics and a responsible research process but does not yet expose a concrete research question register, source map, evidence log or completed study. | Current `research.html` is a short overview with links to projects, Academy and Knowledge. | Add a research index that labels each item as question, literature review, hypothesis, planned experiment, running experiment or reviewed result. Never invent outcomes. |
| ED-04 | High | Laboratory | The page says it is currently a map/log of labs and explicitly says no anonymous code/network/high-risk execution is available, but no useful public experiment records are displayed. | Current `lab.html` mainly lists lab areas and generic links. | Build an experiment record template with objective, environment, protocol, evidence, result, limitations and reproducibility. Empty states must say “no published experiment yet.” |
| ED-05 | Medium | Knowledge library | Six short articles are present, but several are checklist-level summaries with limited technical depth and no consistent visible source apparatus. | The current `knowledge.html` contains six compact details-based entries. | Rework each article around a real reader question, a concrete example, failure modes, sources and a practical verification step. |
| ED-06 | Medium | Homepage | Multiple sections restate the same discover/learn/build/share cycle and use broad brand-level motivational language. | The homepage hero, path chooser, ecosystem diagram and closing CTA overlap in purpose and wording. | Reduce repetition; use homepage space for editorial selection, real project evidence, current learning paths and a precise next action. |
| ED-07 | Medium | Sitemap / search / navigation | The sitemap, automated route manifest, page navigation and product surfaces describe overlapping but not identical route sets. | Sitemap lists 21 URLs; automated manifest lists 25; some intentionally non-indexable routes are mixed into product discovery surfaces. | Define public/indexable, public/utility, legacy, error and private/admin route classes; align navigation, sitemap, search index and robots policy with those classes. |
| ED-08 | Medium | Content Studio / published library | The authoring surface is local-only, while the public published library has no items. | `academy-content-studio.html` labels itself local authoring; `content.js` calls the public Gateway endpoint and correctly handles an empty response. | Document the reviewed publishing path and acceptance gate; do not imply that local approval automatically publishes. |
| UX-01 | Medium | Themes | Theme selection currently uses gendered labels (`boy` / `girl`) and a `classic` base, instead of the four semantic families requested. | Source choices and CSS selectors. | Use neutral product labels (brand, feminine, masculine, neutral); do not infer a user's identity; preserve stored legacy selections during migration. |

### Findings intentionally not asserted as defects

- The empty content library is a genuine zero-item API response, not a proven broken client.
- The Academy “no matching course” and “preparing dashboard” strings can appear in extracted output before the full dynamic interface settles; treat them as pending interactive-browser checks, not confirmed defects.
- The project page's repeated summary in a text extraction needs DOM/browser confirmation before it is filed as a duplicate-rendering defect.
- No Core Web Vitals value, color contrast score, screen-reader result, full mobile clipping result or manual visual-quality rating is claimed in this checkpoint.

## 6. Page purpose and information architecture — working decision

| Page family | Primary audience and problem | Intended value / next action |
|---|---|---|
| Home | New or returning visitor who needs orientation. | Explain the platform in one clear statement, surface a few current high-value routes and evidence-backed updates, and offer one useful next action. |
| Academy / Python | Learner who needs a structured progression rather than scattered links. | Objectives, prerequisites, lessons, exercises, checkpoints and local progress; preserve Python as the strongest course exemplar. |
| AI Workspace | Visitor who needs an honest working surface. | Organize currently usable tools and session state; clearly separate local, consent-gated, planned and unavailable capabilities. |
| Research | Reader evaluating a question or claim. | Show question, source quality, method, evidence status, uncertainty and next review—not an “AI research” marketing summary. |
| Laboratory | Builder reproducing a bounded experiment. | Show setup, method, observations, artifacts, results, limitations and reproducibility; no fictional experiments. |
| Projects / Studio | Visitor assessing actual engineering work. | Problem, scope, architecture, trade-offs, current status, repository/commit/test evidence and known limitations. |
| Engineering topic pages | Learner exploring a specific discipline. | Discipline-specific maps, examples, decision trade-offs, exercises and vetted references; avoid cloning one template across topics. |
| Knowledge / Content | Reader looking for a useful answer or published artifact. | Curated, source-backed articles with explicit update dates and clear distinction between drafts and published content. |
| Tools | Visitor selecting a utility for a specific task. | Searchable catalog with real capability state, data-flow/privacy notes, limits and a direct launch action. |
| UAI / Agent | Machine client discovering permitted public content. | Stable, versioned, read-only contract; no implied device/action permissions. |
| Identity / Contact / Privacy | Visitor verifying public ownership, contact channels and data handling. | Clearly public identity, safe contact links and understandable data-flow disclosures; no implied private account unless implemented. |

## 7. Editorial standard to implement

- Write Persian-first with correct half-space, consistent punctuation, readable RTL line length and explicit treatment of mixed Persian/English technical terms.
- Start from the user's real question or an engineering problem, not a generic introduction.
- Every technical article must state level, prerequisites, objective, scope, examples, limitations and next step.
- Use official documentation, standards, primary research or project repositories as the default references. Verify version-specific claims and record the date reviewed.
- Separate fact, interpretation, hypothesis, planned work, implementation and measured result. Do not call a proposal an experiment or a mockup a product.
- Include at least one substantive artifact where appropriate: code sample, architecture diagram, comparison, test matrix, procedure, decision record, dataset, or reproducible observation.
- Remove repetitive CTA blocks when a contextual link in the body is sufficient.
- A page is not “complete” because it has a paragraph count. It must answer its intended reader's question and supply evidence or a useful next action.

## 8. Theme and responsive contract to implement

- Four freely selectable visual families: **Brand (turquoise signature), Feminine, Masculine, Neutral**.
- Each family must independently support dark and light mode: eight family/mode combinations.
- Family choice and mode choice are separate persisted preferences. Preserve or map old `classic`, `boy`, and `girl` stored values safely; do not discard a returning visitor's selection.
- Every family defines semantic roles for canvas, surfaces, primary/muted text, border, accent, on-accent text, focus, positive, warning, danger, code surface and data visualization.
- Components consume semantic roles rather than hardcoded colors. Route families may have adapters, but one common meaning per semantic token.
- Python, Academy, Studio, Workspace, subtitle and local-authoring environments require explicit adapters; maintain their separate layout/interaction contracts.
- Test contrast and states (default, hover, pressed, focus, disabled, loading, error, success) for all 8 configurations. The requested target is WCAG 2.2 AA; current source audit coverage is WCAG 2.1 A/AA axe rules and does not yet prove 2.2 AA.
- Respect reduced motion, keyboard navigation, 200% zoom/reflow, 320px width and RTL/mixed-script overflow.
- Do not use gender assumptions to select a theme. The visitor chooses any family explicitly.

## 9. Current blockers and safe execution boundaries

- PRs #379 and #382 have overlapping, dirty changes against an outdated base. Navigation and theme implementation work must be reconciled before editing those same files.
- Interactive live-browser tests, physical-device review, full route-by-route control testing, visual snapshot comparison, Lighthouse/Core Web Vitals measurement and manual assistive-technology review remain pending.
- The source repository's current CI is strong and must be preserved; do not remove tests or loosen gates to make a redesign pass.
- Do not change Production Worker/D1, migrations, secrets, Access policies, DNS, retention or live traffic as part of this visual/editorial work.
- Preserve local workspace data, Academy progress, provider vault, private sessions, and PWA/offline behavior. No migration or destructive storage action without a separate plan and evidence.
- Do not introduce code execution, remote device access, unrestricted file access, or anonymous network access to “make the lab interactive.”

## 10. Next implementation sequence

1. Reconcile open navigation/theme PRs (#379 and #382) with current main and agree on a single base before touching their shared files.
2. Publish the page ownership/route-classification map and this evidence-backed product/editorial baseline.
3. Rebuild the three engineering-topic pages as distinct discipline experiences; add source-backed explanations and exercises.
4. Redesign Research and Lab as evidence registries with explicit empty states and experiment lifecycle labels.
5. Curate the first small set of publishable Knowledge/Content entries through review; do not seed fabricated content.
6. Implement the canonical four-family/two-mode token contract, then adapt Python and all specialized route families.
7. Redesign homepage, project proof pages, Academy and Workspace in separate reviewable slices.
8. Add browser interaction, visual regression, WCAG 2.2 AA/manual accessibility, performance and responsive acceptance; rerun exact-head CI.
9. Prepare a Pages-only deployment PR and independently verify the live published commit/assets after successful CI. Keep Gateway/Hub production boundaries unchanged.

## 11. Completion status

- Repository and module inventory: **initial pass complete**.
- Exact main commit and six successful Actions runs: **verified**.
- Pages deployment job and static asset verification for the exact commit: **verified**.
- 25-route read-only rendered content inspection: **complete for content extraction only**.
- Public content endpoint response: **verified empty (zero items) at audit time**.
- Initial product/editorial/design findings: **recorded; not a complete defect census**.
- Full interactive live browser audit: **pending**.
- Detailed review of every lesson/article and every control: **pending**.
- Four theme families/eight configurations: **not implemented**.
- Route-specific visual redesign: **not implemented by this audit checkpoint**.
- Live performance/Core Web Vitals and WCAG 2.2 AA sign-off: **pending**.
- Production changes / new deployment from this redesign: **not performed**.
