# Homepage design direction — 2026-12-01

## Scope

This design pass applies only to the public homepage (`index.html`). It does not replace the shared design-token contract or force a new palette onto Academy, Digital Studio, the Python course, or other route families. The homepage uses a self-contained nested-CSS layer, so its legacy shared stylesheet is not loaded on this route; other routes retain their existing styles.

## Decisions

- Keep Persian-first content, RTL layout, and the existing Vazirmatn font.
- Use a graphite/slate-blue base with a restrained green detail for status and small highlights; do not make emerald the dominant surface color.
- Improve the hero hierarchy and add a compact three-step learning principle strip: understand, build, evaluate.
- Use CSS-only orbital depth, subtle floating motion, and restrained card/hover transitions. Disable decorative animation for reduced-motion users.
- Keep the page framework-free and avoid adding remote image, animation, or JavaScript dependencies.
- Preserve the existing theme toggle, mobile navigation, accessibility landmarks, and honest capability-status labels.
- Add the stylesheet to the exact offline shell and bump the cache version.

## Reference review

- [MotionSites](https://motionsites.ai/): motion-led hero and section prompt inspiration. The current public homepage describes 500 prompts as available and offers an unlimited tier; this implementation does not assume the whole library is free.
- [Land-book](https://land-book.com/): landing-page layout and composition reference. Direct page fetch was blocked during this review, so no specific design was copied.
- [Recent.design](https://recent.design/): current inspiration feed for web, interface, branding, and motion.
- [Landdding](https://landdding.com/): curated landing-page and template gallery, organized by category and platform.
- [Font in Logo](https://fontinlogo.com/): useful for typeface research; brand typography is not copied. The site keeps Vazirmatn for Persian readability.
- [Godly](https://godly.website/): currently redirects to Recent.design and is treated as the same inspiration destination rather than a separate reference.
- [60fps.design](https://60fps.design/): interaction and micro-animation reference. Motion is intentionally low-amplitude and respects reduced-motion settings.

## Verification

The homepage-specific test checks stylesheet wiring, route scoping, light/dark palette support, reduced-motion and forced-colors fallbacks, and service-worker precaching. Full repository and browser acceptance checks run in the existing GitHub Actions workflow.
