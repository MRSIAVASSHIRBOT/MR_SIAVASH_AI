# A1.3 — Identity provider due-diligence snapshot

**Status:** preliminary evidence collection only; no provider selected, approved, connected or configured.  
**Checked:** 2026-12-14. Vendor terms and product documentation can change; re-check the live documents before any contract or implementation decision.

## Decision rule

The site needs an identity provider for OIDC authentication, not a replacement application database. The intended architecture remains a Cloudflare Worker BFF with server-side sessions and the existing D1 ownership model. The provider should receive only the minimum identity data required for authentication; private workspace content remains in the site's own authorized data plane.

No candidate is approved by this snapshot. Public documentation alone is insufficient to determine suitability for a public service that may include minors.

## Preliminary evidence

| Candidate | Verified evidence from official documentation | Constraints / unresolved questions |
|---|---|---|
| **Clerk** | Its Standard Terms (last updated 2026-10-01) state that a customer must not send or store personal information of an end user under 16 without evidence of verifiable parental consent. | This is an explicit operational requirement if the site's audience includes under-16 users. Confirm the exact consent process, what evidence is retained, regional processing, DPA/subprocessors, BFF cookie compatibility, account export and pricing before any use. |
| **Supabase Auth** | Supabase Auth runs in the selected project's region; Frankfurt is listed as an available region. Its data-residency FAQ says core database/Auth/storage and backups stay in the selected region, but account/billing data, support access, telemetry/logs and some content-delivery processing can occur outside it. | The published Terms describe use by Authorized Users for the Customer's internal business purposes. Confirm in writing that the intended public consumer-facing authentication use is permitted under the applicable plan/contract. Region selection is not a blanket guarantee that all processing stays in-region. Review DPA, subprocessor list, backup/deletion behavior, JWT verification and the impact of adding a second hosted database when the site already uses D1. |
| **Firebase Authentication** | The Firebase terms page (last modified 2026-12-04) lists Firebase Authentication under Google Cloud Platform Terms for non-Starter-Tier use and points Starter-Tier use to separate additional terms. The page says that, unless a Data Location Selection is offered and selected, Google may process/store Customer Data in locations where Google or its agents operate. | Confirm which terms apply to the selected tier, whether a suitable data-location commitment is available for Auth, data flows and subprocessors, age/audience conditions, DPA, BFF session integration and export/deletion behavior. Do not assume the standard and Starter tiers share identical terms. |
| **Logto Cloud** | The official Cloud terms (effective 2025-11-24) describe a managed authentication/authorization service licensed for the customer's business needs. Its privacy policy explicitly describes processing data when customers authenticate their own end users under the DPA. Customer Data is stored in the selected tenant region, with stated exceptions for security operations, support or customer instructions. | The reviewed terms do not establish an age-specific rule for end users; absence of a clause in this review is not proof of unrestricted minor eligibility. Obtain written confirmation of intended audience and age/guardian requirements. Verify current region choices, DPA/subprocessors, retention, support access, export/deletion, pricing and current terms. Self-hosted Logto is a separate operational option and requires its own security/maintenance assessment. |

## Source register

- Clerk Standard Terms: https://clerk.com/legal/standard-terms
- Supabase Auth documentation: https://supabase.com/docs/guides/auth
- Supabase available regions: https://supabase.com/docs/guides/platform/regions
- Supabase data residency and transfers FAQ: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- Supabase Terms: https://supabase.com/terms
- Firebase Terms for Firebase Services: https://firebase.google.com/terms
- Logto Cloud Terms: https://logto.io/terms/of-service
- Logto Privacy Policy: https://logto.io/terms/privacy-policy
- IETF RFC 9700 — OAuth 2.0 Security Best Current Practice: https://www.rfc-editor.org/rfc/rfc9700.html
- IETF RFC 9207 — OAuth 2.0 Authorization Server Issuer Identification: https://www.rfc-editor.org/rfc/rfc9207.html

## Evaluation still required

Before scoring or choosing any candidate, obtain current written answers or contractual evidence for:

1. Public consumer use and eligibility for the intended audience, including any under-16 consent obligations and applicable country-specific rules.
2. OIDC Authorization Code + PKCE, issuer/audience validation, signing-key rotation, callback security, logout and account recovery.
3. Secure BFF integration without browser-held provider tokens; session revocation and account-disable propagation.
4. Processing locations for identity records, logs, backups, support and subprocessors; DPA and international transfer safeguards.
5. Data export, deletion, backup expiry, identity unlinking and migration to another provider.
6. Free-tier limits, paid-tier pricing, email/SMS costs, MAU thresholds, rate limits and support commitments.
7. Ability to keep user profiles and workspace data in the existing D1 service without introducing a second source of truth.

## Current decision

**No selection.** Keep guest mode as the only available experience. Do not create a provider tenant for production, enter user data, add credentials, enable public registration or change Worker/D1 configuration as part of this evaluation. A provider recommendation requires a complete scorecard and explicit owner approval.
