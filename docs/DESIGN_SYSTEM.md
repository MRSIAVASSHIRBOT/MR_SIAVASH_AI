# MR_SIAVASH_AI Design System

- **Status:** A2 incremental foundation
- **Applies first to:** the newer public shell (`index.html`, `identity.html`, `projects.html`, `privacy.html`)
- **Primary theme:** Dark Emerald, with the existing light-theme override
- **Implementation:** `assets/css/design-tokens.css`
- **Verification:** `tests/design-system-tokens.test.mjs`

## 1. Design principles

1. Use semantic roles rather than naming colors after their appearance. A component asks for `--ds-color-text-primary`, not “the pale green.”
2. Keep theme values separate from component meaning. The current `data-theme=light` override changes the existing base variables; semantic aliases inherit those values automatically.
3. Preserve intentional route-family differences. The Digital Studio, Academy and standalone tools are not forced into the public-shell palette by this first migration slice.
4. Change visual values only with route-level browser and accessibility evidence. A token migration is not permission to redesign every page.

## 2. Semantic token dictionary

| Group | Tokens | Current public-shell mapping |
|---|---|---|
| Color | `--ds-color-canvas`, `--ds-color-surface`, `--ds-color-surface-raised` | Existing `--bg`, `--surface`, `--surface-2` |
| Color | `--ds-color-border`, `--ds-color-text-primary`, `--ds-color-text-muted` | Existing `--border`, `--text`, `--muted` |
| Color | `--ds-color-accent`, `--ds-color-accent-strong`, `--ds-color-warning`, `--ds-color-focus-ring` | Existing theme-aware accent and warning variables |
| Typography | `--ds-font-family-body`, `--ds-font-size-*`, `--ds-line-height-body`, `--ds-line-height-heading` | Vazirmatn with system fallbacks and a bounded size scale |
| Spacing | `--ds-space-1` through `--ds-space-12` | 4px base scale: 4, 8, 12, 16, 20, 24, 32 and 48px |
| Shape | `--ds-radius-sm`, `--ds-radius-control`, `--ds-radius-card`, `--ds-radius-feature` | 8, 12, current card radius and 28px |
| Elevation | `--ds-shadow-overlay` | Existing dark overlay elevation |
| Focus | `--ds-focus-width`, `--ds-focus-offset` | 3px visible outline and 4px offset |
| Motion | `--ds-motion-duration-*`, `--ds-motion-easing-standard` | 120–550ms, ease; reduced-motion values collapse to 0.01ms |

The `--ds-color-text-on-accent` role is for text rendered on the current accent surface. Recheck contrast before using it with a different theme palette.

## 3. Theme contract

The public-shell stylesheet `assets/css/style.css` owns the Dark Emerald base palette and the `[data-theme=light]` override. The semantic file aliases those values using CSS custom properties. This keeps the light theme synchronized without duplicating the palette.

The token file is loaded **after** `style.css` in the four public-shell pages. The alias stylesheet declares variables only; it does not add layout or component selectors. Existing appearance is therefore preserved while components begin consuming semantic names.

## 4. Route-family stylesheet ownership

| Route family | Current ownership | Migration rule |
|---|---|---|
| Public shell | `assets/css/style.css` + `assets/css/design-tokens.css` | Shared semantic tokens and shell primitives |
| Privacy page | Public shell plus `assets/css/privacy.css` | Page-specific layout follows shared token layer |
| Digital Studio | `studio.css`, `studio-portfolio.css`, `field-notes.css`, `editorial-rebuild.css` and related legacy layers | Preserve editorial treatment; map tokens incrementally with visual checks |
| Academy | `academy.css` plus shared/legacy experience and editorial layers | Keep learning-specific composition; no blind stylesheet reorder |
| Standalone tools and legacy application | Tool-specific stylesheets and legacy shell | Adopt semantic aliases only when a tool is actively refactored |

Import order for the public shell is: base shell stylesheet, semantic token aliases, then any route-specific stylesheet. For other route families, preserve the current import order until browser snapshots and interaction tests justify a change.

## 5. Responsive and accessibility contract

Public-shell breakpoints remain 380px (compact), 700px (mobile navigation/layout), and 900px (tablet/desktop composition). They remain literal media-query values because CSS custom properties are not valid substitutions in media-query conditions.

All interactive controls must expose a visible `:focus-visible` outline. Motion must respect `prefers-reduced-motion: reduce`; reduced motion removes smooth scrolling and collapses nonessential animation/transition duration. Forced-colors behavior remains an explicit accessibility mode, not a palette theme.

Automated route/viewport and axe checks remain regression gates. They do not replace visual inspection of Persian typography, focus order, target size, hierarchy, dialogs, or real-device behavior.

## 6. Incremental adoption and non-goals

This slice adds a semantic token layer to the four newer public-shell routes and uses the focus, typography, motion and radius aliases in the shell stylesheet. It does not:

- change the Dark Emerald or light theme colors;
- redesign the Studio, Academy or standalone-tool routes;
- consolidate or reorder legacy CSS imports;
- introduce a CSS preprocessor, bundler or runtime dependency;
- claim that every route has completed the design-system migration.

Next slices should map one route family at a time, add visual/interaction baselines before changing computed styles, and remove duplicate declarations only when evidence shows no regression.
