# A14 AI & Developer Tools Audit — 2026-11-29

- **Expanded phase:** A14 — AI & Developer Tools
- **Audit baseline:** `main` at `a0a859b92658c59dc11696cd2373f8636a5e5873`
- **Phase posture:** MULTIPLE SAFE LOCAL TOOLS IMPLEMENTED / INTEGRATED DEVELOPER ENVIRONMENT NOT IMPLEMENTED
- **Audit type:** Read-only tool registry, HTML/JS and regression-test review

## 1. Existing tools

The public Tools directory distinguishes local browser tools, educational content, draft-only authoring and online AI capabilities. The inspected tool surfaces include:

- **Python course:** twelve guided lessons, examples, knowledge checks and practice tasks. The website does not execute arbitrary Python; learners run copied code in their own Python 3 environment.
- **Learning Academy:** six courses and thirty chapters with guides, assessments, capstones and browser-local progress.
- **JSON Workbench:** local validation, formatting and compact serialization with byte, nesting-depth and node-count limits. It does not send input to a network endpoint or persist it to browser storage.
- **Subtitle Studio:** local SRT/WebVTT import, editing, video preview, timing quality checks and bounded export. Selected subtitle/media files are processed in the browser and are not uploaded.
- **Academy Content Studio:** browser-local draft authoring and review; local approval metadata is not public publication.
- **Online AI assistant:** a separate consent-gated Gateway service, not a local developer tool or arbitrary code executor.

## 2. Verified safety properties

The inspected JSON Workbench tests cover UTF-8 byte limits, nesting depth, node count, malformed input, serialization and safe text rendering. The client has no fetch or browser storage access for user JSON.

The Subtitle Studio tests cover SRT/VTT parsing, round-trip serialization, malformed intervals, file-size and cue-count limits, reading-speed/overlap/line-length warnings and atomic retiming. The page uses a restrictive CSP and explicitly states that media is not uploaded.

The Python course and Academy explicitly state that user-provided code is not executed by the website. These boundaries must remain visible in the tool directory.

## 3. Gaps

### A14-G1 — No integrated developer IDE

There is no hosted editor with project filesystem, terminal, debugger, build runner, Git operations or isolated execution environment. Code snippets and copy actions are not an IDE.

### A14-G2 — Tool registry is mostly descriptive

The Tools page categorizes and filters tools, but a unified versioned tool manifest with capability, input/output schema, permissions, data classification, availability, owner and failure mode is not yet established for every tool.

### A14-G3 — No SDK or extension runtime

There is no verified third-party extension/plugin execution environment, developer SDK lifecycle, signing, sandboxing or permission prompt system in the public website.

### A14-G4 — No arbitrary code execution

Python/JavaScript snippets are educational and copy-only. Any future execution service requires disposable isolation, no secrets, no default network, strict resource limits, dependency allowlists, abuse protection and cleanup.

### A14-G5 — Tool lifecycle and versioning

Tool pages need explicit supported format/version metadata, compatibility notes, import/export limits, changelog and deprecation policy. Browser-only tools should remain usable offline where appropriate.

### A14-G6 — Integration truthfulness

Online services and planned integrations must not be presented as locally available tools. Every card needs an explicit state and tested capability boundary.

## 4. Acceptance matrix

| Criterion | Status |
|---|---|
| Tools directory with search and category filters | IMPLEMENTED |
| Python learning course | IMPLEMENTED; NO IN-SITE CODE EXECUTION |
| Academy learning and assessment | IMPLEMENTED; BROWSER-LOCAL PROGRESS |
| JSON Workbench | IMPLEMENTED; LOCAL AND BOUNDED |
| Subtitle Studio | IMPLEMENTED; LOCAL MEDIA PROCESSING |
| Draft-only Content Studio | IMPLEMENTED; LOCAL DRAFTS |
| Unified versioned tool capability manifest | PARTIAL |
| Integrated IDE/editor/terminal/debugger | NOT IMPLEMENTED |
| Isolated general code execution | NOT IMPLEMENTED |
| Third-party SDK and extension runtime | NOT IMPLEMENTED |
| Tool signing, permissions and sandboxing | NOT IMPLEMENTED |
| Tool version/compatibility/deprecation lifecycle | PARTIAL |

## 5. Next work

1. Define a versioned tool manifest and validate all tool cards against it.
2. Add capability metadata for execution mode, network access, storage, data classes, supported formats, owner and failure behavior.
3. Add route and offline-shell tests for every local tool.
4. Keep local-only processing explicit and verify no accidental upload or persistence in browser tests.
5. Build developer IDE capabilities only after an isolated runtime threat model and execution budget are accepted.
6. Add an SDK/extension system only with signed packages, narrow permissions, sandboxing, revocation and audit.

## 6. Decision

**A14 is partially implemented.** Several useful, safe browser-local developer tools and learning experiences exist. The platform does not yet provide an integrated IDE, general code execution runtime or extension ecosystem. The next safe milestone is a validated tool manifest and consistent capability disclosure, not an unrestricted terminal in the browser.

This audit was read-only. No user code was executed, no local media or JSON was uploaded, and no Gateway, storage, secret, D1 or Worker deployment was changed.
