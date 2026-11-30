# A0 Platform Foundation Audit — 2026-11-29

- **Product:** `MR_SIAVASH_AI`
- **Expanded phase:** A0 — Platform Foundation
- **Compact phase mapping:** A0 — Static-site foundation, build, routing and hosting boundaries
- **Audit baseline:** `main` at `1bdd35afb2a538b4ac9d3129d627d2bbc051a8f0`
- **Audit type:** Read-only source and CI evidence review
- **Initial phase posture:** EVIDENCE / ACCEPTANCE PENDING
- **Audit conclusion:** EVIDENCE EXISTS; A0 IS NOT YET CLOSED

## 1. Purpose and scope

This audit checks whether the current platform foundation is reproducible, testable, deployable and accurately bounded. It covers the static website, repository quality workflow, GitHub Pages publication, public Gateway CI and the documented separation between the public site, Cloudflare Gateway and private HUB services.

The expanded A0–A22 taxonomy is maintained in the HUB portfolio's [Extended Phase Crosswalk](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_HUB_AI/blob/main/docs/roadmap/EXTENDED_PHASE_CROSSWALK.md). The compact A0–A14 inventory remains the current implementation baseline. This audit does not create a second phase taxonomy or change those identifiers.

## 2. Verified source and CI evidence

### Source baseline

The GitHub `main` branch pointed to:

- Commit: `1bdd35afb2a538b4ac9d3129d627d2bbc051a8f0`
- Commit message: `docs(roadmap): align legacy content docs with canonical phase IDs`
- Commit time: 2026-11-29 09:14:27 UTC

### Exact-commit workflow evidence

All six workflows discovered for this exact source commit completed successfully:

| Workflow | Run | Result | What it establishes |
|---|---:|---|---|
| Quality checks and GitHub Pages deployment | [46246414473](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414473) | SUCCESS | Syntax/structure, OpenAPI validation, static-page payload budgets, repository tests, isolated D1 migration validation, Academy Chromium E2E, accessibility/responsive checks, Pages artifact and deployment |
| Gateway CI | [46246414477](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414477) | SUCCESS | Gateway syntax and Gateway test suite |
| Cloudflare Gateway Preview Runtime Smoke | [46246414455](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414455) | SUCCESS | The configured Preview runtime smoke paths passed; this does not prove that the Preview Worker runs this source commit |
| Workflow Security Audit | [46246414474](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414474) | SUCCESS | Repository workflow security audit completed successfully |
| Cloudflare Gateway Runtime Smoke | [46246414532](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414532) | SUCCESS | The configured runtime smoke paths passed; this does not establish Worker source provenance |
| OpenSSF Scorecard | [46246414482](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/46246414482) | SUCCESS | Scorecard workflow completed successfully |

The Quality/Pages workflow's three jobs all succeeded:

1. **Syntax and structure checks:** JavaScript syntax checks, OpenAPI validation, first-party static-page budgets, repository tests, isolated SQLite migration validation, Academy Chromium E2E, and accessibility/responsive smoke audit.
2. **Prepare GitHub Pages artifact:** public repository-status snapshot generation and artifact upload.
3. **Deploy static site:** Pages configuration, publication, and exact published-asset verification against the commit SHA.

This is positive evidence for the static-site source/build-artifact/deployment path on the audited commit.

## 3. Existing platform boundaries confirmed

The repository architecture describes the primary front end as a static, browser-executed application. Its current browser-local state is not a consumer account, cloud workspace, private profile or cross-device synchronization service.

The public Cloudflare Gateway is a separate deployment and data boundary. Its Worker and D1 resources are not the private HUB runtime. The website's Hub status is generated from allowlisted public GitHub metadata; it is not a live connection to private HUB memory, tasks, files, credentials or agent execution.

Private HUB pairing and agent operations remain gated by the accepted integration boundary in [ADR-0004](../decisions/0004-hub-integration-boundary.md). No direct browser-to-HUB connection or remote device-control authority is implied by A0.

## 4. Gaps and unresolved acceptance

### A0-G1 — Static-host response security headers

The current static website is hosted on GitHub Pages. The threat-model documentation explicitly states that GitHub Pages does not let this repository configure arbitrary HTTP response headers. The HTML meta-delivered CSP does not replace response-header-only controls such as `frame-ancestors`, `X-Frame-Options` or HSTS.

**Required closure:** either (a) select and verify a hosting/CDN layer that can enforce the required response headers, or (b) document the accepted GitHub Pages limitations, compensating controls and residual risk through an owner-reviewed security decision. Do not claim those headers are enforced by the current meta CSP.

### A0-G2 — Separate Pages and Worker provenance

The exact-commit Pages job verified that published static assets matched the audited source commit. The Cloudflare Gateway Preview and Production smoke workflows also passed, but smoke success alone does not prove that either live Worker was built from or deployed from this `main` commit.

The latest repository-recorded Cloudflare control-plane audit is dated 2026-11-23. It records Production and Preview as separate Workers; Preview source annotation was not established at that checkpoint. A fresh read-only Cloudflare control-plane readback is required before making any current Worker-source or deployment-provenance claim.

**Required closure:** keep GitHub Pages, Preview Worker and Production Worker provenance as separate evidence records. Do not infer one from another.

### A0-G3 — Repository protection evidence

The repository roadmap records that `main` was unprotected and had no active rulesets at the 2026-11-23 checkpoint. During this audit, the GitHub branch-protection endpoint returned HTTP 403 to the connected integration, so current protection settings could not be independently verified.

**Required closure:** an authorized repository administrator must verify or configure required reviews and status checks, then record the resulting ruleset/branch-protection evidence. This audit does not claim that the current branch is protected.

### A0-G4 — Static build model

The front end is intentionally published as a static file tree. The current workflow prepares and uploads a Pages artifact; it does not run a root-level bundler or compile step. The Gateway has its own isolated package and test workflow.

**Required closure:** retain the static/no-bundler model as an explicit architecture choice if it remains appropriate. If a compiled front-end build is introduced later, pin its toolchain/dependencies and add clean-build reproducibility checks. A missing bundler is not itself a defect in a deliberately static application.

## 5. Acceptance matrix

| Criterion | Evidence | Status |
|---|---|---|
| Source-controlled, documented static-site foundation | `docs/ARCHITECTURE.md`, site files and repository tree | MET |
| Reproducible automated quality checks on exact main commit | Quality/Pages run 46246414473 | MET FOR AUDITED COMMIT |
| Static artifact preparation and Pages publication | Successful artifact and deploy jobs in run 46246414473 | MET FOR AUDITED COMMIT |
| Published static assets match source commit | `Verify published static assets match this commit` step succeeded | MET FOR AUDITED COMMIT |
| Gateway has separate syntax/test workflow | Gateway CI run 46246414477 | MET FOR AUDITED COMMIT |
| Hosting response-header policy fully enforced or owner-accepted | GitHub Pages header limitation remains documented | OPEN |
| Current Worker source/deployment provenance independently verified | Smoke workflows passed, but source provenance was not proven by them | OPEN |
| Current main protection/ruleset state independently verified | Branch-protection API returned 403; 2026-11-23 roadmap recorded unprotected | OPEN / OWNER EVIDENCE REQUIRED |

## 6. Decision

**A0 remains EVIDENCE / ACCEPTANCE PENDING.**

The core static-site foundation, CI quality path, artifact generation and exact-commit GitHub Pages publication have strong passing evidence. A0 must not be marked DONE until the hosting response-header limitation is resolved or explicitly accepted, and the product records a clean separation of static-site provenance from independently controlled Worker releases.

This audit is read-only with respect to production. It did not deploy or modify Cloudflare Workers, change traffic, run D1 migrations, inspect support-ticket contents, change secrets, or alter Access policies.

## 7. Next actions

1. Record an owner-reviewed decision for the GitHub Pages response-header limitation and the target security-header policy.
2. Obtain a fresh read-only Cloudflare readback for Production and Preview; record Worker version, traffic, source annotation, bindings and D1 migration ledgers separately.
3. Verify current GitHub branch protection/rulesets with an authorized administrator and require the appropriate quality/security checks.
4. After those gates, refresh the A0 status in the canonical phase inventory. Do not promote it to DONE based solely on green CI.


## 8. Live Cloudflare control-plane addendum — 2026-11-29

A separate read-only control-plane readback is now recorded in [CLOUDFLARE_LIVE_READBACK_2026-11-29.md](./CLOUDFLARE_LIVE_READBACK_2026-11-29.md). It supersedes older Worker-settings observations for the date of that readback, but it does not replace the exact-commit GitHub Pages evidence above.

### Current observed Worker state

| Resource | Read-only observation | Interpretation |
|---|---|---|
| Production Worker | `mr-siavash-ai-gateway`, active version `62e8a337-d804-4748-8bb2-d5e0180ee2f8`, 100% traffic | Active deployment exists; repository source SHA is not established |
| Preview Worker | `mr-siavash-ai-gateway-preview`, active version `5c02fb2b-6d7a-4aed-a3ff-2b0cfeb05f9c`, 100% traffic | Active deployment exists; repository source SHA is not established |
| Production query-string redaction | Enabled | Positive telemetry privacy control |
| Preview query-string redaction | **Disabled** | Open privacy issue; Preview release workflow already declares the intended setting as enabled |
| Production D1 | Separate `mr-siavash-ai-prod` binding | The live readback did not query its migration ledger |
| Preview D1 | Separate `mr-siavash-ai-preview` binding | The live readback did not query its migration ledger |

The Preview release workflow is manual-only and configures `observability.redactQueryString: true`, then verifies the resulting setting. The current live Preview Worker predates that verified release path. The safe remediation is to run the reviewed Preview release from the intended source SHA, then re-read the active version and setting. Do not toggle the setting outside the reviewed release process.

The current release documentation also records that Production D1 is behind the repository migration gate and requires a separate migration/backup/restore approval. A successful Worker smoke test or isolated SQLite test is not evidence that remote D1 migrations have been applied.

### Updated A0 acceptance

- Static Pages source/build/deployment evidence: **MET FOR THE AUDITED COMMIT**.
- Production query-string redaction: **MET IN LIVE READBACK**.
- Preview query-string redaction: **OPEN — ENABLED IN RELEASE CONFIG, NOT YET VERIFIED LIVE**.
- Production and Preview Worker source provenance: **OPEN**.
- Remote D1 migration-ledger state: **OPEN FOR THIS READBACK; REQUIRES SEPARATE READ-ONLY QUERY**.
- GitHub Pages response-header limitation and branch-protection evidence: **OPEN**.

**A0 remains EVIDENCE / ACCEPTANCE PENDING.** No Cloudflare setting, Worker, D1 database, traffic allocation, secret, Access policy or DNS record was changed by this addendum.
