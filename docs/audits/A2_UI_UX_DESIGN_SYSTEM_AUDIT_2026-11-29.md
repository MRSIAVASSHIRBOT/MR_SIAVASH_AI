# A2 UI/UX & Design System Audit — 2026-11-29

- **Product:** `MR_SIAVASH_AI`
- **Expanded phase:** A2 — UI/UX & Design System
- **Compact phase mapping:** A2 — shared visual language, route-level presentation systems, responsive behavior and accessibility
- **Audit baseline:** `main` at `bcd5549c40b29f968ec73b657e8326cca28f2ae3`
- **Audit type:** Read-only HTML/CSS/test/CI inspection
- **Phase posture:** PARTIALLY IMPLEMENTED / DESIGN-SYSTEM CONSOLIDATION OPEN
- **Conclusion:** Responsive and accessibility foundations exist, but there is no single documented, mechanically enforced design-token contract across the complete site.

## 1. Scope and source evidence

The review inspected the root CSS surfaces (`styles.css`, `foundation.css`, `experience.css`, `experience-next.css`, `brand-refresh.css`, `editorial-rebuild.css`, `studio.css`), the newer `assets/css/style.css` and route-specific stylesheets including `academy.css`. It also inspected stylesheet imports in `index.html`, `identity.html`, `projects.html`, `privacy.html`, `studio.html` and `academy.html`, plus the browser accessibility audit and its repository regression test.

The audited main commit's six CI workflows were green at the time of review. The Quality/Pages workflow includes the browser accessibility and responsive smoke audit. This is useful evidence, but it does not by itself establish that all route families share one coherent design system.

## 2. What is already implemented

### 2.1 Newer public-site shell

The current `index.html`, `identity.html`, `projects.html` and `privacy.html` use the newer `assets/css/style.css` system. It defines a dark-first palette, a light theme override through `data-theme=light`, typography, layout primitives, focus states, responsive navigation and component styles.

The home page exposes an explicit theme toggle and a mobile navigation control. The newer shell uses semantic page landmarks, a skip link, Persian document language/direction and a viewport declaration.

### 2.2 Existing route-level design systems

The site also contains intentionally distinct surfaces:

- `studio.html` uses a multi-layer editorial/portfolio composition, including a light editorial visual treatment.
- `academy.html` combines its own learning components with shared and later override stylesheets.
- The older homepage shell and some dedicated tools continue to use their own root-level stylesheets.

These pages should not be forcibly flattened into one appearance. Their differences can be legitimate product design choices. The missing piece is a documented design-system contract explaining which tokens and interaction rules are global and which are owned by a route family.

### 2.3 Accessibility and responsive foundation

The browser audit in `scripts/site-accessibility-e2e.cjs` covers 19 public routes and includes document title, language/direction and main landmark; visible primary heading; duplicate IDs and unlabeled controls; unnamed buttons/links, image alternative text and iframe titles; unsafe new-window links; content overflow; and axe checks tagged for WCAG 2.1 A/AA and best practices.

The workflow runs the audit in a pinned Playwright/Chromium environment. The site CSS also contains reduced-motion rules in several design layers. These are positive foundations; per-route and per-component behavior still needs consistent acceptance.

## 3. Consolidation gaps

### A2-G1 — No canonical token contract

Several CSS entry points independently declare similarly named tokens with different values and semantic meanings. Examples include `--bg`, `--surface`, `--text`, `--muted`, `--green`, `--accent`, `--focus-ring` and `--radius`.

The newer `assets/css/style.css` uses `--accent` and `--border`, while the legacy Emerald layers use `--green` and `--line`. The Studio/Academy presentation layers have their own variables and overrides. This makes cross-page components harder to maintain and creates a risk that shared components silently inherit the wrong semantic token.

**Required closure:** define a documented token contract with semantic names for color, typography, spacing, radii, elevation, focus, motion and breakpoints. Route-specific themes may map those semantic tokens to different palettes.

### A2-G2 — CSS cascade and ownership are difficult to reason about

Some route pages import several large stylesheets in sequence. For example, `academy.html` loads the general shell, Studio/Academy layers, experience and editorial override layers. `studio.html` also loads several legacy and editorial layers. Later declarations use broad selectors and `!important`, increasing the cost of safe visual changes.

**Required closure:** document stylesheet ownership and import order; isolate route-specific styles; reduce global override leakage incrementally. Do not delete or reorder existing stylesheets without browser regression evidence.

### A2-G3 — Design direction is not fully specified across route families

The newer public shell is Dark Emerald-first with a light option, while the Studio and Academy editorial layer presents a light paper/blue treatment. This may be intentional, but the product brief currently does not define whether those route families are exceptions, independent sub-brands or transitional visual variants.

**Required closure:** record the route-family design direction and approved exceptions. Preserve the current route appearance until visual review confirms any change.

### A2-G4 — Motion rules need a common contract

Reduced-motion handling exists in multiple CSS files, but the audit does not establish one shared motion token set or prove every animated component respects the same reduced-motion policy.

**Required closure:** define motion duration/easing tokens and a common reduced-motion baseline; test animation, transitions, auto-scrolling and decorative motion under `prefers-reduced-motion: reduce`.

### A2-G5 — Accessibility tests do not replace visual and interaction review

Automated axe and responsive overflow checks are valuable but cannot fully validate hierarchy, visual consistency, readable Persian typography, target size, focus order, modal behavior, motion comfort or real-device rendering.

**Required closure:** add a documented visual/interaction acceptance matrix for critical flows and viewport families. Keep automated checks as regression gates, not as a substitute for design review.

## 4. Recommended design-system structure

Adopt a small, layered contract rather than one monolithic CSS file:

1. **Foundation tokens:** semantic color roles, typography scale, spacing scale, radii, borders, elevation, focus and motion.
2. **Theme maps:** Dark Emerald as the primary public-site theme; light/editorial variants only where explicitly approved.
3. **Shared primitives:** buttons, links, cards, form controls, navigation, dialogs, badges and status indicators.
4. **Route-family composition:** public shell, Digital Studio, Academy and standalone tools own their layout and specialized components.
5. **Accessibility baseline:** keyboard focus, reduced motion, contrast, semantic structure, zoom/reflow and target-size requirements.
6. **Verification:** route/viewport matrix, visual snapshots for critical routes, interaction checks and automated accessibility tests.

The semantic token layer should not dictate one palette for every page. For example, `--color-text-primary` is a semantic role; its value can differ between Dark Emerald and an approved light editorial theme.

## 5. Acceptance matrix

| Criterion | Evidence | Status |
|---|---|---|
| Dark-first public-site theme and light option | `assets/css/style.css`, `index.html`, theme toggle | MET FOR NEWER PUBLIC SHELL |
| Shared typography and base layout | Newer public shell | PARTIAL |
| Route-family stylesheets and responsive rules | Studio, Academy and dedicated tool styles | MET, OWNERSHIP NEEDS DOCUMENTATION |
| Automated accessibility audit | Playwright + axe workflow | MET AS AUTOMATED BASELINE |
| Multi-route responsive overflow checks | Browser audit across 19 routes and configured viewports | MET AS AUTOMATED BASELINE |
| Canonical semantic token dictionary | Multiple independent token namespaces remain | OPEN |
| Explicit theme map and route-family exceptions | Dark Emerald and light editorial layers coexist without one concise contract | OPEN |
| Common motion/reduced-motion contract | Rules are distributed across CSS files | OPEN |
| Visual regression and interaction review | Not established by the inspected automated checks | OPEN |
| CSS ownership/import-order policy | Multi-layer cascade remains difficult to reason about | OPEN |

## 6. Implementation sequence

1. Publish the token dictionary and route-family ownership map without changing rendered output.
2. Add a small shared token stylesheet and map existing route tokens to semantic aliases incrementally.
3. Add tests that verify required tokens, focus states and reduced-motion rules exist in every supported route family.
4. Consolidate duplicate rules only when computed-style and browser snapshots show no unintended visual regression.
5. Add visual/interaction acceptance for home, profile, Studio, Academy, privacy, tools and mobile navigation.
6. Update design documentation and route coverage whenever a new page or theme is introduced.

## 7. Decision

**A2 remains PARTIALLY IMPLEMENTED.**

The website already has a substantial responsive and accessibility foundation, plus several mature visual treatments. It does not yet have one enforceable design-system contract across all route families. The next safe step is to document tokens, theme ownership and CSS boundaries first, then consolidate incrementally with visual regression evidence.

This audit is read-only. It did not modify stylesheets, alter the public theme, change route presentation, deploy the site or change user data.


## 8. Implementation update — 2026-11-29

A first, appearance-preserving consolidation slice has been added on branch `feat/a2-semantic-design-token-contract-2026-11-29`:

- `assets/css/design-tokens.css` defines semantic color, typography, spacing, radius, elevation, focus and motion roles by aliasing the existing public-shell theme variables.
- `index.html`, `identity.html`, `projects.html` and `privacy.html` load the token layer after the public-shell stylesheet. The current Dark Emerald and light-theme values are not changed.
- `assets/css/style.css` now consumes semantic aliases for the shell canvas/text, focus outline, card radius and selected motion timings.
- The new file is part of the exact Service Worker shell allowlist; the shell cache increments from v75 to v76.
- `docs/DESIGN_SYSTEM.md` records route-family ownership and the incremental migration policy.
- `tests/design-system-tokens.test.mjs` checks token presence, theme aliasing, stylesheet order, offline precache/version and reduced-motion tokens.

**Scope limitation:** this first slice covers the four newer public-shell pages. Studio, Academy, legacy and standalone tool styles remain independently owned; no stylesheet reordering or blanket CSS replacement was performed. A2 remains PARTIAL until these route families receive mapped tokens and visual/interaction acceptance evidence.


## 8. Implementation update — route-family token adapters — 2026-11-29

A second appearance-preserving A2 slice extends the semantic alias layer:

- The shared token contract now resolves both public-shell variable names (`--accent`, `--border`) and legacy/editorial names (`--experience-accent`, `--experience-border`, `--green`, `--line`, `--amber`, `--focus-ring`, `--ink`).
- `studio.html`, `academy.html`, `legacy-app.html` and `academy-content-studio.html` load `assets/css/design-tokens.css` after their complete stylesheet stacks. Each page now declares an explicit `data-route-family` marker for route-level testing and future mapping.
- Shared body text/canvas, focus outline and skip-link surfaces in `styles.css` consume semantic aliases with fallbacks to the existing values. `studio.css` uses the semantic text and focus aliases with its original fallback values.
- The new shell's four public pages continue to load the alias layer after their base palette. Route-specific privacy CSS remains after it.
- Service Worker shell cache advanced from v76 to v77. The token CSS was already in the exact precache allowlist, so the shell asset count remains unchanged.
- Regression tests now verify legacy variable fallback chains, route-family identity markers, import order, the v77 offline cache and reduced-motion tokens.

**Scope limitation:** this is an adapter and shared-shell adoption slice. Academy content components and Studio editorial components retain their own styling until visual baselines support component-by-component migration. A2 remains PARTIAL.
