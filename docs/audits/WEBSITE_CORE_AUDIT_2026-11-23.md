# Website Core audit — 2026-11-23

## Scope reviewed

The active public shell is the Persian-first RTL site rooted at `index.html`, with shared presentation in `assets/css/style.css` and behavior in `assets/js/main.js`. The audited public routes are:

- `index.html` — home and public identity
- `learn.html` — learning paths
- `projects.html` — project portfolio
- `knowledge.html` — searchable knowledge articles
- `contact.html` — public contact channels
- `privacy.html` — privacy notice
- `404.html` — not-found experience

## Existing capabilities confirmed from source

- Persian document language and RTL direction, viewport metadata, canonical URLs, descriptions, Open Graph metadata and page-specific titles are present on the reviewed pages.
- Shared navigation has a mobile toggle, `aria-expanded` state, Escape-key close, outside-click close and close-on-navigation behavior.
- The shared stylesheet includes responsive breakpoints at 900px, 700px and 380px, 44px interactive control sizing for the primary navigation/toggles, visible keyboard focus, reduced-motion handling and forced-colors adjustments.
- The site uses a consistent Dark Emerald palette with a light-theme override.
- The public shell uses a skip link, semantic landmarks, page-specific main content and reduced-motion-aware reveal behavior.
- The knowledge page has client-side category/search filtering; progress controls remain browser-local.
- The public site remains static. No consumer login, private cloud profile, or Hub agent execution is implied by this frontend audit.

## Changes in this phase

- Mobile navigation now has a bounded viewport-relative height, internal scrolling and contained overscroll so a long menu remains usable on short screens.
- Anchor targets receive a scroll offset aligned with the sticky header, reducing hidden headings when following in-page links.
- Very narrow viewports receive tighter horizontal menu insets.

## Verification status

The merged A1 source was included in the mainline Quality/Pages run [45171666354](https://github.com/MRSIAVASSHIRBOT/MR_SIAVASH_AI/actions/runs/45171666354), which passed 419/419 repository tests, Academy Chromium E2E, and the accessibility/responsive browser smoke at 390×844 and 1440×900. The final Pages deployment then verified all 25 published assets against main commit `e9127c341cca1d05add53e0d88a9fb6fab6a46db`. This is automated browser/Pages evidence, not a substitute for manual testing on a range of physical devices or assistive technologies.

## Remaining manual acceptance

- Check keyboard-only navigation and focus restoration on real browsers.
- Check 320px, 360px, 390px, tablet and desktop viewports, including landscape.
- Check browser zoom/reflow, contrast in both themes, and screen-reader announcements.
- Crawl all local and external links and verify production Pages assets after the eventual approved release.
