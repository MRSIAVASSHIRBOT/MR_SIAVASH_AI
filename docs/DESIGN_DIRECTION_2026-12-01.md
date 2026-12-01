# Site-wide visual refresh — 2026-12-01

## Scope

This pass replaces the previous homepage-only treatment with one Persian-first design language across public pages and interactive workspaces. Public routes load `assets/css/site-visual-system.css`; the Studio, Academy, Python course, content editor, legacy workspace and subtitle studio load `assets/css/workspace-visual-system.css` after their existing feature styles.

## Design direction

- Dark surfaces use ink, graphite and mineral blue; light mode uses warm paper and restrained ink. Copper is a small editorial accent, while green is reserved for status meaning.
- Layout hierarchy relies on typography, editorial spacing, thin rules, numbered sections and route-specific composition rather than repeated gradient cards or floating AI-style orbs.
- The homepage uses a personal field-notes composition: a clear working method, real learning paths, current projects and evidence-oriented publishing.
- Interactive environments retain their own information architecture and controls. The workspace visual layer changes presentation, not course progress, editor state, local storage, search, filters, upload/export or support workflows.
- Motion is reduced to small interface transitions. Reduced-motion and forced-colors preferences are supported.
- Persian RTL and Vazirmatn remain the default. No new remote assets, UI framework, animation library or JavaScript dependency is introduced.

## Reference decisions

- [Land-book](https://land-book.com/) and [Landdding](https://landdding.com/) inform page hierarchy and curation, not direct copying.
- [Recent.design](https://recent.design/) is used as the current visual-reference feed. [Godly](https://godly.website/) currently redirects into Recent.design, so it is not counted as an independent source.
- [MotionSites](https://motionsites.ai/) informs restrained motion ideas; the implementation does not assume the full prompt library is free.
- [60fps.design](https://60fps.design/) informs small, useful interaction details, not constant animation.
- [Font in Logo](https://fontinlogo.com/) is a type research reference only. The site does not copy other brands' marks or type identities.

The intent is to avoid template sameness: fewer visual tricks, more specific editorial hierarchy, honest copy, and a distinct composition for each page family.

## Verification

- Static page payload budget remains enforced for the homepage and heavier routes.
- Repository tests cover route stylesheet ownership, PWA precache assets, theme metadata and content contracts.
- Chromium checks exercise public routes, workspace routes, multiple responsive sizes, keyboard accessibility, reduced motion, WCAG checks, failed requests and Service Worker cache state.
- Pages publication verification compares the deployed bytes of both visual-system stylesheets against the exact source commit.
