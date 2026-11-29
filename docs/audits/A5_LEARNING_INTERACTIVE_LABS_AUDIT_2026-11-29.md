# A5 Learning & Interactive Labs Audit — 2026-11-29

- **Expanded phase:** A5 — Learning & Interactive Labs
- **Audit baseline:** `main` at `75e1aeea4293ab6276675a24fd4976b6492f2404`
- **Phase posture:** LEARNING EXPERIENCE IMPLEMENTED / TRUE EXECUTABLE LABS NOT IMPLEMENTED
- **Audit type:** Read-only source and test inspection

## 1. Existing learning capability

The Learning Academy is a substantial browser-based learning product, not merely a course index. The inspected source and regression tests establish:

- Six structured courses: HTML, CSS, JavaScript, Git/GitHub, Linux and defensive Web Security.
- Thirty chapters, each with structured learning guides, goals, concepts, practice, challenges, checklists and common pitfalls.
- Course assessments with deterministic grading and explanations.
- Capstone project briefs, deliverables and rubrics.
- Six bounded JavaScript practice challenges with expected-output grading.
- Browser-local progress, resume metadata, dashboard summaries and derived learning achievements.
- JSON backup import/export with schema/size validation, printable learning report and assessment CSV export.
- Search integration, offline-shell assets, responsive styles, keyboard focus and reduced-motion support.
- A bounded tutor integration through the existing Gateway. This is an AI assistance path, not a general code-execution environment.

The separate `learn.html` path offers simpler learner checklists. `python.html` provides a guided beginner course. The `lab.html` page describes planned AI, software, network/Linux and secure labs.

## 2. Critical execution boundary

The Academy practice runner evaluates a small allowlisted set of predefined challenges against expected outputs. This is not arbitrary code execution. Course snippets are rendered as text. The site does not expose an unrestricted shell, arbitrary Python runtime, public network scanner, VM, container or remote device control.

The `lab.html` route explicitly states that anonymous code execution, external network access and risky tool execution are not enabled. This is the correct safe default. A future lab runtime must be isolated and resource-bounded, with no implicit access to production secrets, private HUB resources or user devices.

## 3. Existing verification

The Academy regression suite asserts six courses and thirty chapters; structured guides for every chapter; assessment and capstone behavior; bounded browser-local progress and backup; safe text rendering; search integration; offline-shell inclusion; responsive layout; focus and reduced-motion behavior; and achievement derivation.

The current audit did not run a fresh local browser session or execute arbitrary learner code. It records source/test coverage, not proof of a deployed remote execution environment.

## 4. Gaps

### A5-G1 — No general isolated lab runtime

There is no approved, isolated execution service for learner-supplied Python, JavaScript or shell exercises. The current fixed-output practice runner must not be marketed as a general code runner.

### A5-G2 — Lab page is informational

The Technical Lab page is a roadmap and safety-boundary page. It does not provide persistent experiment workspaces, reproducible runtime environments, resource budgets or execution transcripts.

### A5-G3 — Learning evidence is browser-local

Progress, assessment results and derived achievements remain on the current browser profile. They are not verified credentials, cloud learner records or cross-device synchronization.

### A5-G4 — Tutor is not a substitute for assessment

The Gateway tutor can assist with explanations using bounded site context. It must not silently grade high-stakes work, execute generated code or claim that model-generated answers are authoritative.

### A5-G5 — Course quality and freshness governance

The source review does not establish a regular review cadence, source/version metadata for every lesson, independent technical review, or a complete accessibility review of every assessment and error state.

### A5-G6 — Safe isolation and abuse controls are future prerequisites

Before adding a real execution runtime, the architecture must specify disposable isolation, CPU/memory/time/output limits, filesystem/network policy, dependency allowlists, concurrency quotas, cleanup, abuse monitoring and an explicit ban on production/HUB credentials in learner environments.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Structured learning paths and six-course Academy | MET |
| Thirty chapter guides and practical tasks | MET |
| Assessments and capstone rubrics | MET |
| Bounded predefined JavaScript practice challenges | MET |
| Local progress, resume, export and recovery | MET, BROWSER-LOCAL ONLY |
| Search and offline shell integration | MET |
| Tutor integration | IMPLEMENTED WITH BOUNDED GATEWAY CONTRACT; END-TO-END CURRENT ACCEPTANCE REQUIRED |
| General Python/JavaScript execution environment | NOT IMPLEMENTED |
| Isolated Linux/network/secure lab runtime | NOT IMPLEMENTED |
| Reproducible experiment workspaces and run history | NOT IMPLEMENTED |
| Course source/version/review governance | PARTIAL |
| Cloud learner accounts and cross-device progress | NOT IMPLEMENTED; SEPARATE A1 DEPENDENCY |

## 6. Safe implementation sequence

1. Improve static learning quality first: add source/version/review metadata and validate course completeness.
2. Add deterministic, non-executing practice types for Python and networking fundamentals where output can be safely validated.
3. Define a lab-runtime threat model and isolation contract before selecting infrastructure.
4. Prototype one isolated, low-risk execution environment with no network access, no secrets, short timeout, strict resource limits and disposable filesystem.
5. Add negative tests for escape attempts, resource exhaustion, output floods, stale jobs, cross-tenant access and cleanup failures.
6. Add learner experiment history only after its privacy, retention, deletion and export behavior is documented.
7. Keep HUB agent execution and device control out of the public learning runtime unless separately authorized and independently secured.

## 7. Decision

**A5 is partially implemented with a strong learning foundation.** The course, assessment and local-progress experience is real. The advertised Technical Lab runtime is not yet real and must remain clearly marked as planned. The next engineering milestone is content quality/freshness governance, followed by a tightly isolated single-runtime prototype only after a security design review.

This audit was read-only. No learner data, account records, CMS content, Gateway settings, D1 state, Worker deployment or external network execution was changed.
