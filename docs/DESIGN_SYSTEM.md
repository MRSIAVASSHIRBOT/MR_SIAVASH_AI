# MR_SIAVASH_AI Design System

- **Status:** A2 incremental foundation
- **Public-shell routes:** `index.html`, `identity.html`, `projects.html`, `privacy.html`
- **Extended route adapters:** `studio.html`, `academy.html`, `legacy-app.html`, `academy-content-studio.html`
- **Primary theme:** Dark Emerald in the new shell; existing editorial, Academy and legacy themes remain independently owned
- **Implementation:** `assets/css/design-tokens.css`
- **Verification:** `tests/design-system-tokens.test.mjs`

## 1. Design principles

1. Use semantic roles rather than naming colors after their appearance. A component asks for `--ds-color-text-primary`, not “the pale green.”
2. Keep theme values separate from component meaning. Route themes map their own existing variables into shared semantic roles.
3. Preserve intentional route-family differences. The Digital Studio, Academy and legacy application are not forced into the public-shell palette.
4. Change visual values only with route-level browser and accessibility evidence. A token migration is not permission to redesign every page.

## 2. Semantic token dictionary

| Group | Tokens | Mapping policy |
|---|---|---|
| Color | `--ds-color-canvas`, `--ds-color-surface`, `--ds-color-surface-raised` | `--bg`, `--surface`, `--surface-2` from the active route theme |
| Color | `--ds-color-border` | Prefer `--experience-border`, then `--border`, then legacy `--line` |
| Color | `--ds-color-text-primary`, `--ds-color-text-muted` | `--text` and `--muted` |
| Color | `--ds-color-accent`, `--ds-color-accent-strong` | Prefer `--experience-accent*`, then public-shell `--accent*`, then legacy `--green*` |
| Color | `--ds-color-warning`, `--ds-color-focus-ring` | `--warning` / `--amber` and `--focus-ring` / route accent fallbacks |
| Typography | `--ds-font-family-body`, `--ds-font-size-*`, `--ds-line-height-*` | Vazirmatn with system fallbacks and a bounded size scale |
| Spacing | `--ds-space-1` through `--ds-space-12` | 4px base scale: 4, 8, 12, 16, 20, 24, 32 and 48px |
| Shape | `--ds-radius-sm`, `--ds-radius-control`, `--ds-radius-card`, `--ds-radius-feature` | 8, 12, route `--radius` and 28px |
| Elevation | `--ds-shadow-overlay` | Prefer route `--experience-shadow`, then legacy `--shadow` |
| Focus | `--ds-focus-width`, `--ds-focus-offset` | 3px visible outline and 4px offset, with component-level overrides allowed |
| Motion | `--ds-motion-duration-*`, `--ds-motion-easing-standard` | 120–550ms; route easing fallback; reduced-motion values collapse to 0.01ms |

The `--ds-color-text-on-accent` role uses the route's `--ink` value when one exists, otherwise a dark text fallback. Check contrast before applying it to a new surface.

## 3. Theme contract

The new public shell's `assets/css/style.css` owns the Dark Emerald base palette and `[data-theme=light]` override. Semantic aliases inherit the active variables; they do not duplicate the palette.

Legacy theme layers expose different names: some use `--green` and `--line`, while editorial layers use `--experience-accent`, `--experience-border`, `--amber` and `--focus-ring`. The semantic layer resolves these in a documented fallback order. It does not rewrite those source variables.

The token file is loaded after the base palette on the four public-shell pages. It is loaded last on the multi-stylesheet Studio, Academy, Legacy App and Academy Content Studio routes, so aliases observe the final route-level cascade.

## 4. Route-family stylesheet ownership

| Route family | Current ownership | Semantic adoption |
|---|---|---|
| Public shell | `assets/css/style.css` + `assets/css/design-tokens.css` | Body text/canvas, focus, card radius and selected motion use semantic aliases |
| Privacy page | Public shell plus `assets/css/privacy.css` | Shared semantic aliases; privacy-specific layout remains local |
| Digital Studio | `styles.css`, `atelier.css`, `studio-portfolio.css`, `field-notes.css`, `brand-refresh.css`, `editorial-rebuild.css` | Route variables are mapped through the shared aliases; editorial components remain locally styled |
| Academy | `styles.css`, `studio.css`, `academy.css`, `experience-next.css`, `atelier.css`, `field-notes.css`, `brand-refresh.css`, `editorial-rebuild.css` | Shared body/focus aliases; Academy course components retain their own palette pending component-by-component migration |
| Legacy application | `styles.css`, support/Python/experience/Studio layers and `foundation.css` | Shared body/focus aliases use the final legacy theme variables |
| Academy Content Studio | `styles.css`, `academy.css`, brand/editorial layers | Token adapter is loaded after the route stack; component migration remains incremental |

Do not reorder or remove legacy stylesheets without route-level browser evidence. The token layer is an adapter, not a cascade-reset stylesheet.

## 5. Responsive and accessibility contract

Public-shell breakpoints remain 380px (compact), 700px (mobile navigation/layout), and 900px (tablet/desktop composition). They remain literal media-query values because CSS custom properties are not valid substitutions in media-query conditions.

All interactive controls must expose a visible `:focus-visible` outline. Motion must respect `prefers-reduced-motion: reduce`; reduced motion removes smooth scrolling and collapses nonessential animation/transition duration. Forced-colors behavior remains an explicit accessibility mode, not a palette theme.

Automated route/viewport and axe checks remain regression gates. They do not replace visual inspection of Persian typography, focus order, target size, hierarchy, dialogs or real-device behavior.

## 6. Incremental adoption and non-goals

The current implementation establishes shared aliases across the public shell and four additional route families. Shared body and focus surfaces in `styles.css` and `studio.css` consume the aliases with legacy fallbacks. The token file is part of the exact offline shell allowlist; Service Worker cache v77 includes the latest HTML/CSS route assets.

This is not a claim that every component has migrated. In particular, Academy course components, Studio editorial cards and standalone tool controls still contain route-owned styling. Future work should migrate one component family at a time after computed-style and browser/interaction baselines are captured.

This increment does not:

- change the existing Dark Emerald, Academy or editorial palette values;
- redesign Studio, Academy or legacy pages;
- flatten route-level styles or globally reorder imports;
- introduce a CSS preprocessor, bundler or runtime dependency;
- claim A2 is complete.
