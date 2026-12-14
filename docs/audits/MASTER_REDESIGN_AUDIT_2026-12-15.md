# MR_SIAVASH_AI Master Redesign — Audit Baseline
## Audit checkpoint: 2026-12-15

- Repository: `MRSIAVASSHIRBOT/MR_SIAVASH_AI`
- Audited branch: `main`
- Exact source baseline: `48d33a2d6a17eb3a1bc75c242bc843685dd40ac2`
- Scope of this checkpoint: repository metadata, current source entry points, theme implementation, design-system documentation, route manifest, existing browser-audit coverage, and exact-head CI evidence.
- Audit posture: **INITIAL SOURCE AUDIT — NOT A FULL VISUAL OR RUNTIME SIGN-OFF**
- No application files, user data, secrets, Gateway configuration, database migrations, or production settings were changed.

## 1. Repository and release state

- Default branch: `main`; repository is public and the connected account has Admin/Maintain/Push permissions.
- No open pull requests were returned by the repository-scoped open-PR search at the time of this checkpoint.
- Exact main head: `48d33a2d6a17eb3a1bc75c242bc843685dd40ac2` (commit dated 2026-12-14).
- The latest exact-head GitHub Actions query returned six completed successful workflows:
  - OpenSSF Scorecard — run 49406231058
  - Cloudflare Gateway Runtime Smoke — run 49406229274
  - Gateway CI — run 49406229182
  - Workflow Security Audit — run 49406229349
  - Cloudflare Gateway Preview Runtime Smoke — run 49406229320
  - Quality checks and GitHub Pages deployment — run 49406229368
- The successful Pages workflow is evidence of CI publication, not a substitute for an independent interactive review of the live site. The browser URL could not be independently inspected with the available web page reader during this checkpoint.

## 2. Route inventory

The current Playwright/axe route manifest in `scripts/site-accessibility-e2e.cjs` contains 25 routes:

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

The route manifest is the current automated browser-audit set, not proof that every linked, generated, administrative, or future route has already received a complete manual review.

## 3. Existing design and theme architecture

The repository already has substantial visual infrastructure:

- `assets/css/public-design-system.css` provides the public-shell palette, layout primitives, typography, focus treatment and responsive navigation.
- `assets/css/site-wide-rebuild.css` applies a shared responsive visual layer across public/application route families; its default site accent is cyan/turquoise (`#56d9d2`).
- `assets/css/design-tokens.css` defines semantic aliases, typography, spacing, shape, elevation, focus and motion tokens, but its own documentation describes adoption as incremental.
- `assets/css/visual-themes.css` currently contains explicit overrides for the `boy` and `girl` palettes. The default `classic` palette inherits the base public design system.
- `assets/js/visual-themes.js` currently exposes three choices: `classic`, `boy`, and `girl`.
- `assets/js/main.js` initializes the saved palette and light/dark mode, then lazy-loads the theme chooser.
- `python.html` is a separately styled course with its own stylesheet and theme control; it is deliberately excluded from the shared site-wide stylesheet route assertion.
- Studio, Academy, Workspace, subtitle tooling, and other specialized route families retain their own component layers. This separation protects their workflows but increases the need for a clear shared token and theme contract.

## 4. Verified design-system gaps

| ID | Severity | Finding | Evidence / root cause | Required remediation |
|---|---|---|---|---|
| DS-01 | High | Only three selectable palette families exist, not the four required by the master brief. | The theme chooser lists `classic`, `boy`, `girl`; no explicit neutral/minimal family exists. | Define and implement four explicit semantic families: brand, girl, boy, neutral. Keep light/dark mode orthogonal to palette selection. |
| DS-02 | High | The primary brand accent is not yet a single enforced semantic role across all shared components. | `site-wide-rebuild.css` defines `--site-accent: #56d9d2`, while `public-design-system.css` defines a separate muted-green `--accent`; components can consume different accent variables. | Establish canonical semantic tokens and map every route-family token adapter to them without flattening intentional layouts. |
| DS-03 | Medium | Browser chrome theme-color values for the default palette do not match the base public-shell canvas values. | `assets/js/main.js` uses classic theme-color values `#07131a` / `#f2f8f9`; the public design system uses `#111820` / `#f1eee8`. | Derive browser theme-color from the active semantic theme tokens and test all palette/mode combinations. |
| DS-04 | High | The standalone Python course is outside the current shared palette implementation. | `python.html` has an independent `python-course.css` stack and is excluded from the shared visual-system route assertion. | Add a deliberate Python route-family adapter for all four palettes and both modes while preserving course-specific component design and progress behavior. |
| DS-05 | Medium | The documented token adoption remains incremental, with route-family-owned styling and multiple stylesheet stacks. | `docs/DESIGN_SYSTEM.md` and the existing A2 audit explicitly describe partial adoption and retained route-local component styling. | Publish a route-family ownership map and migrate component families incrementally with computed-style and browser regression evidence. |
| DS-06 | Medium | Current automated accessibility/overflow checks do not constitute visual-regression acceptance. | Playwright/axe checks validate semantics, WCAG 2.1 A/AA tags, content overflow and selected interactions; no pixel-diff visual baseline is declared in the inspected route audit. | Add visual acceptance for critical route/viewport/theme combinations, plus manual typography, keyboard, screen-reader, zoom/reflow and real-device review. |

These are six distinct, source-supported findings in the initial design-system scope. They are not a count of all defects across the repository. No artificial issue count is being targeted.

## 5. Existing quality coverage to preserve

The current browser audit is valuable and must remain in the quality gate. It checks document title, language/direction, main landmark, visible heading, duplicate IDs, control names, button/link names, image alt text, iframe titles, safe external links, content overflow and axe-core WCAG 2.1 A/AA/best-practice rules. It also checks the Python course's title/description clipping and theme toggle.

The repository README additionally documents Academy Chromium acceptance, local workspace recovery and portability tests, service-worker boundaries, gateway contract tests, static asset budgets, and security workflows. These tests are existing product behavior and are not to be deleted to simplify the redesign.

## 6. Important boundaries

- Preserve all current learning, local workspace, Studio, AI Workspace, content, support, offline/PWA, Gateway and integration behavior.
- Do not expose HUB private memory, files, tasks, conversations, approvals, credentials or device capabilities through the public website.
- Do not modify Cloudflare Production Worker/D1, migrations, secrets, Access policies, DNS, retention, or traffic as part of a visual redesign.
- Do not treat successful GitHub Pages deployment as proof that Gateway/Hub integrations or every user-facing workflow are live.
- Do not remove route-specific CSS until browser and interaction evidence proves the replacement is equivalent or better.
- No visual quality, contrast, Core Web Vitals, or manual accessibility result is claimed by this source-only checkpoint.

## 7. Next implementation sequence

1. Finalize the canonical four-family/two-mode token contract and route-family ownership matrix.
2. Implement the brand palette as the turquoise signature system and explicitly define the neutral palette.
3. Rebuild the girl palette from its semantic color roles, then validate contrast and component states.
4. Align the boy palette with the same semantic roles and interaction states.
5. Add the Python route-family adapter without altering course behavior.
6. Extend browser acceptance across all 25 routes, four palettes, both modes, and agreed viewport classes; add visual baselines for representative critical routes.
7. Redesign each route family and its page-specific compositions in controlled PR slices.
8. Run exact-head CI, browser tests, performance checks and security/accessibility review before any release decision.

## 8. Completion status

- Repository/source baseline identified: **complete for this checkpoint**.
- Automated route manifest identified: **25 routes**.
- Initial design-system findings recorded: **6**.
- Full per-page visual inspection: **not yet complete**.
- Full interactive browser regression: **not yet executed in this session**.
- Four-family/two-mode implementation: **not yet complete**.
- Production release: **not performed**.
