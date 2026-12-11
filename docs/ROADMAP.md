# Current project and release checkpoint — 2026-12-10

> **Latest evidence snapshot:** see [2026-12-10 release and migration status](RELEASE_STATUS.md) for the exact main SHA, Pages deployment, production Worker version, source annotation comparison, D1 migration ledger, production monitor results and remaining owner/Preview/Hub gates. Historical sections below are preserved as history, not current pointers.

> **Portfolio alignment — 2026-11-27:** MR_SIAVASH_AI is the public-facing product (A0–A14). Public Gateway and static-site evidence must remain distinct from private HUB runtime and EL_AGENT device health. The canonical four-product phase gates are maintained in the [HUB portfolio inventory](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/blob/main/docs/roadmap/FOUR_PRODUCT_TECHNICAL_PHASES.md); portfolio authority is [ADR-0051](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/blob/main/docs/architecture/decisions/ADR-0051-four-product-ecosystem-scope-and-telegram-ownership.md).


This section is the current source/control-plane snapshot. Earlier deployment and test summaries below are historical and must not be used as a live release pointer.

## Source mainline

- Current GitHub `main`: `1d62ffc6e1c98e1c76b32c656c34e6d4d961e662` (post-merge Production Availability Monitor trigger and credential-free checkout).
- A5 server-backed content publishing and editorial CMS merged in [PR #296](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/296).
- A1 responsive/accessibility matrix, A3 private Hub boundary contract, and A4 Access-protected read-only service status merged in [PR #300](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/300).
- Exact-head PR #300 validation passed: 432/432 repository tests; 78/78 Gateway tests; OpenAPI validation; isolated D1 validation (8 migrations, 15 tables, 33 indexes); Academy Chromium E2E; WCAG/accessibility audit; and 18 routes × 7 viewport sizes with no reported horizontal overflow.
- All six post-merge workflows succeeded on exact `main` SHA `d0e33d046bd1f3ab90d4fba29fa084bda5443256`: Quality/Pages, Gateway CI, Workflow Security Audit, OpenSSF Scorecard, Preview Runtime Smoke and Production Runtime Smoke. The Quality/Pages run also verified published static assets against this commit.
- [PR #303](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/303) carries the documentation-only reconciliation of live release evidence and manual runbooks; it does not change Worker code or live services.

## Live Cloudflare readback (read-only)

- Production Worker `mr-siavash-ai-gateway`: active v14 at 100% traffic, source annotation `1616545a2e204cb378e2c824299412ca20ef598b`. Current main is 169 commits ahead / 0 behind that source commit.
- Preview Worker `mr-siavash-ai-gateway-preview`: active v10 at 100% traffic, with no repository commit annotation; exact source provenance is unverified.
- Production query-string redaction is enabled; Preview query-string redaction is disabled. Preview logs persist; Preview traces are disabled.
- Both Production and Preview D1 ledgers contain only migrations 0001–0005. Migrations 0006–0008 are not recorded as applied in either live database. Isolated SQLite CI success is not evidence of remote D1 migration.
- GitHub reports `main.protected=false` and no active repository rulesets. The detailed branch-protection API returned 403 to the connected integration, so reviewer and required-check settings could not be independently inspected.

## Release gates still open

1. Run the approved manual Preview release from reviewed main; apply and verify Preview D1 migrations 0006–0008 and their required tables; deploy the reviewed Worker; verify exact source annotation and 100% traffic.
2. Confirm Preview query-string redaction becomes enabled through the release path; current live readback is false.
3. Complete authenticated Preview acceptance for the new Admin service-status endpoint, A5 editorial workflow, published-content reads and grounded SSE.
4. Complete and record a backup/restore rehearsal and rollback review before any Production mutation.
5. Separately review and authorize additive Production migrations 0006–0008, run the SELECT-only preflight (which requires all 0001–0008 migrations and five feature tables), and require explicit owner authorization before any Production Worker release.
6. Configure and verify repository branch protection/rulesets with required review and status checks.

No Worker upload/deployment, traffic change, D1 write/migration, secret or Access-policy change, DNS edit, or production-data mutation is claimed by the source/CI integration or the read-only audit above.

---

# Product roadmap — parallel workstreams

> **Verified GitHub Pages publication snapshot — 2026-11-21 18:47 UTC (historical, not a live HEAD pointer):** At this snapshot, `main` was `fb216eaf10d04a0a0b6c1092640a5c2f72d4af8d`, after PRs [#244](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/244), [#245](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/245), and [#246](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/246). PR #244 delivered the Dark Emerald public-site identity, privacy page, shared navigation and Service Worker v69 offline route. PRs #245 and #246 were documentation and regression-test maintenance only. Main Quality / Pages run [44937374557](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374557) passed on the snapshot SHA: **369/369 repository tests**, JavaScript syntax, OpenAPI validation, five isolated D1 migrations (10 tables, 18 indexes), Academy Chromium E2E, accessibility/responsive checks, Pages deployment, and exact published-asset verification. Gateway CI [44937374484](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374484), Workflow Security Audit [44937374559](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374559), OpenSSF Scorecard [44937374513](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374513), Gateway Runtime Smoke [44937374521](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374521), and Preview Runtime Smoke [44937374498](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/44937374498) succeeded on the same SHA.
>
> **Interpretation:** This is a dated evidence snapshot, not a continuously updated pointer to `main`. Later documentation-only commits may advance the branch without changing the runtime release described here. Use the live GitHub `main` ref for the current repository HEAD.
>
> **Cloudflare boundary:** no fresh Cloudflare control-plane version/source readback is included in this snapshot. Successful Gateway runtime smoke checks do not prove that this commit is the active Production or Preview Worker source. Production Worker releases and D1 changes remain independently gated.

## Historical release evidence (archive)

The following checkpoint is retained for audit history only. Its source SHAs, deployment IDs, runtime configuration, traffic weights, and check results describe the dates written below; they are not claims about current GitHub or Cloudflare state.

> Latest public-site release verified 2026-11-11 from main commit `c19db5fec591e6bcd5be2d0a46828395854a4f3a`. GitHub Pages workflow run [43054525410](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/43054525410) completed successfully. Its quality gate passed 264/264 Node tests, OpenAPI validation, isolated D1 migration validation (3 migrations, 7 tables, 15 indexes), real Academy Chromium acceptance, and a five-route axe-core accessibility audit for WCAG 2.1 A/AA plus best-practice rules. The static site deployment completed for this exact commit. Production Gateway smoke run [43054525494](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/43054525494) and Preview Gateway smoke run [43054525426](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/43054525426) both passed health/readiness, public support API read-only checks, exact-origin CORS, and untrusted-origin denial; Preview additionally passed D1 readiness, module catalog, grounded-assistant fallback, and fail-closed support/admin checks. These are runtime smoke results, not a fresh Cloudflare control-plane deployment/version readback.
>
> Last full Cloudflare control-plane readback: 2026-11-10, against main commit `971a5e702876a0bc78b19c55b8b0daf358471c5b`. Production release workflow run `42801780384` completed successfully from that exact commit. At that time Cloudflare reported active Production deployment `cb861582-86ea-4899-8cff-273062d9b36c`, with Worker version `146709f7-8158-40c8-aa80-b8b0772787f1` receiving 100% of traffic; version 12 recorded that source commit. The release gate then passed 58/58 Node tests, OpenAPI validation (9 operations, 7 paths, 14 schemas), and isolated D1 migration checks (3 migrations, 7 tables, 15 indexes). Its post-deploy smoke verified liveness, D1 readiness, module propagation, privacy-consent enforcement, support-route behavior, trusted/untrusted CORS, and a real Workers AI request that returned `mode: ai_grounded` with non-empty sources. Production had the `AI` and `DB` bindings, a 90-day support-retention setting, and a daily `0 3 * * *` cleanup schedule. The Preview Worker was last read back at 100% traffic on version 6 under deployment `66ccb720-01cb-43e0-9b14-6d1500fa2581`, using isolated D1, its own Access/AI configuration, and a separate daily 03:00 UTC retention schedule. Treat these deployment IDs and configuration details as the 2026-11-10 snapshot, not a current 2026-11-11 control-plane assertion. The schedule is configured; this does not by itself prove that a cleanup execution has occurred. Production administrator One-time PIN sign-in was owner-confirmed on 2026-11-10; end-to-end administrator ticket workflow acceptance and Preview sign-in remain separate checks. GitHub main branch protection remains disabled (issue #70 is open).

The workstreams progress together behind shared release gates. A module is not production-ready merely because its card or UI exists. Shared integration rules are defined in docs/PLATFORM_CONTRACTS.md.

| Workstream | Near-term deliverable | Acceptance gate |
| --- | --- | --- |
| Product and identity | Versioned external module registry with runtime validation, public/private information boundary | JSON Schema and runtime validator remain in parity; IDs, categories and capability states validate before rendering; released module IDs are protected by a compatibility regression test; persistent retry/recovery UI is available when catalog loading fails; local cross-tab updates are validated and explicitly documented as last-write-wins; favorites survive catalog outages and reconcile after recovery; UI never implies unimplemented capabilities |
| Front-end platform | Accessible navigation, responsive motion system, restrictive static CSP, robust local state, atomic offline shell precache with network-first module metadata refresh | Keyboard, mobile-navigation accessibility, shortcut focus-safety, bounded and frame-throttled pointer parallax with reduced-motion and coarse-pointer fallbacks, validated cross-tab storage-event synchronization, CSP and referrer-policy regression checks, schema-driven backup import/export, import/export regression tests, full-capacity and failed-storage rollback tests, non-destructive recovery after unreadable, malformed, unsupported-version, or repaired snapshots; explicit validated-backup recovery; legacy migration validation; cross-tab recovery-lock enforcement for remote writes and storage-clear events, plus install tests proving an incomplete shell cannot activate, bounded module-registry network-refresh/offline-fallback cache validation (64 KiB envelope cap), plus registry network-refresh/offline-fallback tests, and runtime tests proving API/private responses bypass the service-worker cache |
| Backend/API | Versioned OpenAPI contract, tenant-scoped D1 schema, internal principal mapping, and health/public metadata boundary | Automated OpenAPI validation plus in-memory migration/backfill/foreign-key tests in CI; then Wrangler-local D1 tests, preview migration, contract tests and cross-account isolation tests before production |
| Identity and privacy | Authentication lifecycle and authorization matrix | Negative tests prove cross-account access is denied |
| AI and agents | Production Workers AI assistant uses the normalized provider adapter and grounded-source response contract; bounded agent runtime remains separate in MR_SIAVASH_HUB_AI | Provider errors fail closed to the safe fallback; rate limits and grounded-source checks remain enforced; cross-project access requires the ADR-0004 pairing and authorization gates |
| Learning and security | Six-path Academy (30 chapters), browser-local progress dashboard, resume position, Python course and defensive web-security learning | Progress migration, malformed-storage recovery, resume logic, mobile/accessibility behavior and offline-shell coverage remain tested; no cloud account or remote execution is implied |
| Creator and knowledge | Reusable content/resource metadata contracts | Search, export and ownership rules documented |
| Operations | Main-only CI deployment gate, monitoring, backup and rollback | Only successful main-branch runs can deploy; deployment URL is surfaced; restoration is tested |

## Release stages

### Stage A — static product baseline
Current site, local workspace, module catalog, PWA shell and repository checks. This is a prototype, not a hosted account platform.

### Stage B — backend contract and threat model

The OpenAPI contract and threat model are implemented and validated in CI. The Worker is now deployed to both Production and an isolated Preview environment. Production serves health/readiness, versioned public module metadata, a grounded Workers AI assistant, public support-ticket routes, and Access-protected administrator routes. Production and Preview use separate D1 resources; do not reapply migrations 0001–0003 or clear existing data as part of routine deployment.

Cloudflare Access protects `/admin` and `/v1/admin/*`; the Worker independently verifies Access JWT signature, issuer, audience, expiry and administrator allowlist. Query-string redaction and invocation telemetry remain configured. The Production release smoke verifies liveness, D1 readiness, module propagation, privacy-consent enforcement, support-route contracts, trusted/untrusted CORS and a real grounded Workers AI response. The release workflow also verifies the selected retention configuration and restores the previous traffic split if a post-deploy smoke check fails.

Production Workers AI is enabled through the `AI` binding. The owner-selected 90-day support-retention period is configured with a daily `0 3 * * *` cleanup schedule. A configured schedule is not evidence that a scheduled cleanup has already executed; operational monitoring should confirm the first run and subsequent outcomes. The successful release smoke proves key API and security boundaries, not complete end-to-end ticket lifecycle acceptance. Review ticket creation, administrator triage/reply, retention impact, backup/restore and user-facing privacy copy before broad public rollout.

### Stage C — first real service

The initial Production Worker release is complete. The next acceptance gate is end-to-end verification of the nine-module API, support-ticket lifecycle, Access-protected administrator session and ticket workflow, first scheduled-retention execution, observability, backup/restore, rollback and mobile/offline behavior. Do not infer complete service acceptance from a successful release smoke alone. User accounts and cloud workspace persistence remain blocked on choosing and reviewing an identity provider and cross-user isolation model.


### Stage D — independent modules
Add AI, agent, developer, security, learning, creator and knowledge capabilities through versioned contracts and shared identity/permission boundaries.

### Stage E — production readiness
Complete accessibility, security, reliability, privacy, observability, backup/restore and incident-response reviews.

## Learning Academy progress dashboard — 2026-11-09

The Academy now provides six structured learning paths with 30 chapters, plus the separate 12-lesson Python course. Its dashboard summarizes completed chapters, total progress, paths with progress and completed courses. The resume action returns to the saved active course and next incomplete or last active chapter.

Progress remains browser-local under the existing storage key, preserving prior completion arrays while adding validated resume metadata. The new pure progress module normalizes malformed, oversized, duplicate and out-of-range records; it does not introduce user accounts, cloud synchronization or server-side learner profiles. The module is included in the versioned offline shell (service-worker cache v43).

Acceptance gates:
- Legacy progress is preserved and normalized without changing the existing storage key.
- Summary calculations ignore duplicate and invalid chapter indexes.
- Resume logic handles unfinished chapters, completed chapters and fully completed courses.
- Lesson samples continue to render as text; no HTML injection or in-browser code execution is added.
- The progress module is included in the atomic offline shell and its cache version is updated.
- Mobile layout, keyboard focus, reduced motion and forced-colors behavior remain covered.
- UI copy clearly states that progress is stored only in the current browser.

## Digital studio experience — 2026-11-09

The feature branch adds a dedicated studio page for a truthful public profile, selected repositories, learning entry paths, a conceptual architecture view, safe copy-only code snippets, development principles, CI/release links, and locally saved project bookmarks. These are static/public surfaces; they do not imply hosted accounts, cloud synchronization, arbitrary code execution, live uptime monitoring, or unverified skill credentials.

Acceptance gates:
- Portfolio links point to the owner's known public repositories; project status labels remain descriptive rather than fabricated metrics.
- Saved projects are restricted to a small allowlist and remain local to the current browser.
- Code snippets are displayed and copied only; no user-supplied code is executed.
- New page assets are included in the atomic offline shell and syntax-checked in CI.
- Search index validates and exposes studio sections.
- Responsive layout, keyboard focus, reduced-motion and forced-colors behavior remain covered.


## Cross-project integration — public metadata implemented; private pairing proposed

MR_SIAVASH_AI remains the public identity, portfolio and learning surface. MR_SIAVASH_HUB_AI remains a separate local-first agent runtime. No shared identity, private data store, live API session or agent execution path exists between them.

Stage 1 is implemented as a build-time generated, versioned snapshot of the Hub's public main-branch commit and latest CI metadata. The generator allowlists fields, bounds response size, validates GitHub URLs and falls back to an explicit unavailable state. It does not call the Hub API or report local runtime health. Stage 2 remains owner-initiated pairing; private features must preserve Hub-side authentication, ownership, policy checks, approvals and audit. Do not create a public tunnel to the local runtime, wildcard CORS, browser-stored long-lived credentials or direct browser access to private Hub data. See docs/decisions/0004-hub-integration-boundary.md.


## Curated knowledge library — first content expansion

The home experience now includes eight guides spanning technical learning and general digital literacy: deliberate practice, responsible AI use, software debugging, account security, information verification, file organization and backups, task decomposition, and technical career evidence. The guides use native disclosure elements, are keyboard accessible, searchable through the existing bounded search index, and included in the offline shell.

Acceptance gates:
- Existing academy course IDs and browser-local progress format remain unchanged.
- Knowledge articles remain static reviewed content; no user-submitted HTML or runtime execution is introduced.
- Search index remains within its 100-item client-side bound.
- Offline shell is versioned atomically and existing PWA/navigation tests pass.


## Python practice lab — 2026-11-11

The beginner Python path retains its original 12 lesson IDs and browser-local progress key. Every lesson now has a separate practical task with explicit steps, acceptance criteria, and a sample output. The task panel is rendered through textContent and DOM node creation; arbitrary learner code is not executed in the browser. The course remains offline-capable through the versioned static shell (v43).

Acceptance gates:
- All 12 lessons have exactly one task, a non-empty set of steps and criteria, and a sample output.
- Existing multiple-choice knowledge checks and local progress format remain compatible.
- No browser-side Python runtime, third-party CDN, or arbitrary code execution is introduced.
- Responsive layout, reduced-motion preference, keyboard access, and offline precache remain covered by tests.


## Academy chapter-depth expansion — 2026-11-11

All 30 chapters across HTML, CSS, JavaScript, Git/GitHub, Linux and defensive web security now have a structured companion guide. Each guide defines a learning objective, key concepts, guided practice, an independent challenge, acceptance criteria and common mistakes. The content is maintained in `academy-guides.mjs`, separate from the course/progress model so existing course IDs and browser-local completion records remain stable.

Acceptance gates:
- Exactly six paths and 30 complete chapter guides are validated by tests.
- Guide content is rendered using DOM nodes and `textContent`; no user-controlled HTML execution is introduced.
- Existing lesson completion and resume metadata remain unchanged.
- The guide module is included in the versioned offline shell (service-worker cache v44).
- Mobile layout, keyboard disclosure behavior and forced-colors support are covered by the shared Academy styles.


## Academy assessment and capstone layer — 2026-11-11

The six Academy learning paths now include five-question knowledge checks (30 questions total) and one practical capstone brief per path. Assessment results use an 80% pass threshold and show answer explanations only after submission. Each capstone includes deliverables and a self-review rubric.

Learner assessment results and capstone checklist selections are stored locally under the separate `mr-siavash-ai.academy.assessments.v1` key. Existing lesson progress remains under `mr-siavash-ai.academy.v1`; neither is synchronized to a cloud account. A passed quiz is a local learning milestone, not a credential or externally verified certification.

Acceptance gates:
- Six course assessments, 30 unique questions and six capstone briefs are validated.
- Missing or out-of-range answers are treated as unanswered; the pass threshold is 80%.
- Assessment and checklist state is normalized against known course IDs and bounded indexes before persistence.
- Questions, options, feedback and project content are rendered with DOM text nodes / `textContent`; no dynamic HTML execution is introduced.
- The assessment module is part of the explicit offline shell allowlist (service-worker cache v45).
- Existing lesson completion and resume state remain compatible.


## Academy platform expansion (2026-11-11)

- Portfolio: browser-local learner report, per-path progress and assessment/capstone checklist status, derived achievements, JSON export and print output. Evidence is self-reported and not an official credential.
- Tutor: frontend integration with the existing verified-context Gateway assistant; bounded message, timeout, no credentials, no action execution, and same-origin source-link validation.
- Existing dashboard, 30 chapter guides, six assessments/capstones, public knowledge library and protected support administration are reused rather than duplicated.
- The challenge/achievement progression model is derived from normalized lesson, assessment, capstone and practice evidence and remains browser-local; it is not a credential.
- Remaining production work: isolated interactive coding execution, Academy-specific content administration, and end-to-end browser acceptance. These require separate sandbox and operational acceptance gates; they must not be described as complete merely because static UI exists.


## Academy practice and authoring extension (2026-11-11)

- Added six beginner JavaScript challenges with expected-output grading, attempt counts, validated local progress, and portfolio achievements.
- Added a separate sandboxed iframe runner with a no-network child CSP and bounded message/output handling. This is not a server-grade hostile-code execution service and has no guaranteed hard CPU/memory quotas.
- Added a local-only curriculum draft workspace with bounded fields, a 100-draft cap, JSON import/export, and no publish capability. Publication remains a reviewed repository change.
- Remaining: a server-backed isolated code execution service with enforced resource quotas; authenticated, persistent curriculum CMS with reviewed publication workflow; browser-level end-to-end testing on real devices.


## Academy draft review workflow — 2026-11-17

The browser-local content studio now provides a live, text-only lesson preview with field-level completeness feedback. User-authored content is rendered with DOM text nodes rather than HTML interpretation, and the authoring page plus preview module are included in the offline shell. The workspace remains local-only: drafts are not published, synced, or sent to a remote service. Browser acceptance covers malicious markup as text, incomplete-field feedback, and offline authoring.

## Repository progress checkpoint — 2026-11-23

- **A5 — Public content and editorial CMS:** merged to `main` in PR #296 at commit `56591804bc863346318991b0d6412673f949b4eb`. The repository now contains the revisioned publishing API, public published-content reads, Access-protected editorial workflow, immutable revisions and audit records. Migration `0008` is source-controlled; this does **not** mean it has been applied to Preview or Production D1. No Worker deployment or D1 mutation was performed as part of the merge.
- **A1 — Responsive audit:** the consolidated follow-up expands browser acceptance to 18 public routes and seven viewport sizes from 320×640 through 1440×900.
- **A3 — Hub boundary:** the connector boundary and acceptance plan explicitly keep private Hub pairing and remote agent execution unimplemented. The proposed first step is a Hub-initiated outbound connector; no public tunnel or private-context forwarding is introduced.
- **A4 — Admin status:** the consolidated follow-up adds an Access-protected, read-only service-status endpoint and UI for D1, schema readiness, Workers AI binding presence and support-retention configuration. The response does not expose secret values. The dashboard and service-only refresh handlers are independently registered and covered by regression assertions.
- **A1/A3/A4 follow-up:** merged to `main` in [PR #300](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/pull/300). Exact-head validation passed 432/432 repository tests, 78/78 Gateway tests, OpenAPI, isolated D1 migration checks (8 migrations / 15 tables / 33 indexes), Academy Chromium E2E, WCAG accessibility and the 18-route × 7-viewport responsive matrix. All six post-merge workflows also passed on the resulting `main` commit. Preview acceptance remains a separate release gate; no Worker/D1 deployment is inferred from source merge or Runtime Smoke.
- Keep static Pages publication, Cloudflare Worker release, D1 migration, secrets/configuration changes, and live Hub/Telegram acceptance as separate gates. A source merge does not satisfy those operational gates.
