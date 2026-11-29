# A9 Hub Integration Audit — 2026-11-29

- **Expanded phase:** A9 — Hub Integration
- **Audit baseline:** `main` at `75e1aeea4293ab6276675a24fd4976b6492f2404`
- **Phase posture:** PUBLIC METADATA BOUNDARY IMPLEMENTED / PRIVATE PAIRING NOT IMPLEMENTED
- **Audit type:** Read-only ADR, contract and test review

## 1. Current integration state

The accepted ADR-0004 defines the authority boundary between the public MR_SIAVASH_AI website/Gateway and the local-first MR_SIAVASH_HUB_AI control plane.

The website may show a bounded build-time snapshot of public GitHub commit and CI metadata. The public status contract explicitly reports the private runtime as not connected. This metadata does not establish live Hub health and does not include private tasks, memory, files, prompts, credentials, tool output or local logs.

The Hub remains authoritative for owner identity, private memory and knowledge, tasks, files, agent runs, tool policy, approvals and execution audit. The public website and Gateway have separate deployments and identity boundaries. No shared database, session or private runtime connection is established.

## 2. Accepted future pairing design

The design contract proposes owner-initiated pairing through a Hub-side connector that initiates outbound HTTPS requests. It requires exact-origin and environment binding, short-lived single-use challenges, explicit owner consent, narrowly scoped revocable credentials, proof-of-possession, replay protection, idempotency, request limits, Hub-side authorization on every request and structured audit events.

The first proposed scope is intentionally limited to public assistant processing. It excludes private owner identity, Telegram identity, memory, private knowledge, tasks, files, tools, device actions and approval bypass. If the connector is unavailable, the public assistant must use its existing verified-public-knowledge fallback.

## 3. Current verification and boundaries

The repository contains:
- accepted ADR-0004;
- the Website/Hub Gateway contract;
- a proposed hybrid contract manifest maintained by the Hub repository;
- regression tests that assert outbound-only pairing, scoped credentials, disabled private agent execution and the absence of unsafe shortcuts.

These are architecture and source-level safeguards. They do not prove that a pairing protocol, connector, relay route, D1 schema, credential flow or live Hub session has been deployed.

## 4. Gaps

### A9-G1 — No live pairing lifecycle

Challenge creation, owner confirmation, connector registration, proof-of-possession, revocation and expiry are not implemented end to end.

### A9-G2 — No deployed relay endpoints

The proposed manifest remains a design contract. The public Gateway has no verified active private-Hub relay route.

### A9-G3 — No connector runtime

No production-ready Hub-side connector lifecycle, outbound polling, signed request protocol, lease management or reconnect behavior is established by this website repository.

### A9-G4 — Cross-repository security acceptance

The protocol requires coordinated implementation and negative tests in both repositories. A passing website test cannot prove Hub-side authorization or vice versa.

### A9-G5 — Operational and privacy lifecycle

Pairing inventory, audit retention, key rotation, incident revocation, connector offline behavior, owner recovery and remote-hosting implications require reviewed runbooks.

## 5. Acceptance matrix

| Criterion | Status |
|---|---|
| Separate public-site and private-Hub authorities | MET BY ACCEPTED ADR |
| Public allowlisted GitHub metadata snapshot | IMPLEMENTED |
| Explicit not-connected runtime state | IMPLEMENTED |
| Owner-initiated pairing design | DOCUMENTED / PROPOSED |
| Hub outbound-only connector | NOT IMPLEMENTED END TO END |
| Short-lived scoped credentials and revocation | DESIGN ONLY |
| Proof-of-possession and replay protection | DESIGN ONLY |
| Live Gateway relay endpoints | NOT IMPLEMENTED |
| Cross-repository authorization and isolation tests | NOT IMPLEMENTED |
| Bounded private agent actions | NOT IMPLEMENTED |
| Production deployment and operational runbooks | NOT IMPLEMENTED |

## 6. Next work

1. Keep the current public status snapshot and not-connected label; do not add a public tunnel or direct browser-to-Hub fetch.
2. Reconcile the Website and Hub contract manifests before implementation.
3. Implement pairing first in isolated Preview environments in both repositories.
4. Test wrong origin, unpaired client, expired/revoked challenge, replay, stale lease, duplicate completion, wrong owner, unauthorized scope, connector offline and malformed signature.
5. Prove Hub-side authorization for every request and verify no private data enters public logs or browser storage.
6. Require explicit approval and audit evidence before any consequential agent action.
7. Perform a separate remote-hosting threat model if local-first outbound pairing is ever replaced.

## 7. Decision

**A9 is partially implemented.** The public metadata integration and safe separation boundary are implemented and documented. Private Hub pairing and agent operations remain proposed and unavailable. Do not change user-facing claims until both repositories pass end-to-end security acceptance.

This audit was read-only. No pairing was initiated, no connector credential was created, no Hub runtime was contacted, and no Gateway route, D1 schema, secret, Access policy or Worker deployment was changed.
