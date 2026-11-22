# Operational Capability Framework — Public Website Integration

**Status:** Product and architecture requirements; this document does not claim every feature is implemented.

MR_SIAVASH_AI is the public identity, learning workspace and public assistant surface. It should expose selected capability-framework behaviors as safe, user-visible features, without becoming a private Hub console.

## Capabilities to apply
- **GPI (Goal-to-Prompt Intelligence):** Public user input can be clarified and converted into structured learning/research/help requests, with clear scope and expected result.
- **AWI (Autonomous Workflow Intelligence):** For safe public tasks, use a bounded flow: understand request → retrieve allowed public context → plan → perform permitted actions → validate response → show result and limitations. No unattended consequential actions.
- **CGI (Capability Gap Intelligence):** Detect missing content, tool support, knowledge or unavailable Gateway/provider state; show honest alternatives or next steps instead of invented answers.
- **PAIOS coordination:** Organize public modules, content/learning paths, project showcase, public tools, Gateway health/status, priorities and feedback. Keep it modular and maintainable.
- **Evidence and learning:** Learning modules include goals, prerequisites, practice, expected outcomes, feedback and checkpoints. Project cards distinguish shipped, preview and planned.
- **Research/knowledge:** Search only permitted public sources; cite and date time-sensitive claims when available; identify uncertainty.
- **Quality/security:** Persian RTL, accessibility, responsive usability, clear consent, sanitized errors, rate limiting, privacy-minimizing analytics, no credentials/private context in frontend.

## Boundary contracts
- Public context only. Never forward Hub owner memory, private tasks, secrets, device status or private Telegram context.
- Any public Gateway call uses a documented allowlist and disclosed data scope; fail gracefully when unavailable.
- The website is an interface, not the authority for private policies or execution.

## Acceptance targets
- User goals and outputs are clearly represented; broad requests have a bounded plan.
- Missing capability and Gateway failures are visible, not masked.
- Course/project status is evidence-based.
- Public/private separation has tests and a reviewable contract.
