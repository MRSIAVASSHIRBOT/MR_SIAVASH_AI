# Phase A12 — Privacy-safe aggregate analytics

Status: partial implementation. This is anonymous aggregate product analytics, not an identifiable CRM.

## Consent and browser behavior

- Analytics is disabled by default.
- The privacy page exposes an explicit opt-in checkbox and save action. The browser stores only the granted/denied preference in localStorage.
- The shared site script emits `page_view` only when consent is granted. It sends a fixed route key and fixed event enum to the Gateway, with `credentials: omit`, `referrerPolicy: no-referrer`, and `cache: no-store`.
- Revoking consent writes `denied`; subsequent page views are not sent. No event is emitted merely because the user visits the website before opting in.

## Data contract

`POST /v1/analytics/events` accepts an exact three-field envelope: `{ consent: true, event, route }`. The event and route values must match source-controlled allowlists, and the JSON body is capped at 2 KiB. Unknown fields, free text, identity dimensions, unapproved routes, and missing consent are rejected.

The browser integration emits `page_view` on page entry and emits `tool_open` / `content_open` only when a visitor with granted analytics consent follows a tool-card or content-card link. These events use only the fixed `tools` or `content` route key; tool names, content titles, slugs, search text and other input are not sent. The API also reserves `assistant_open` and `support_open`; those remain uninstrumented until their UI hooks have a documented purpose and tests.

## Storage and retention

Migration `0009_privacy_safe_analytics.sql` creates `privacy_safe_analytics_daily`, keyed by `(event_date, event_type, route_key)`. It stores only a bounded integer counter and update timestamp. It has no columns for a user, email, device, session, IP address, referrer, user-agent, prompt, or message.

The existing rate limiter remains a separate mechanism: it computes a short-lived hashed IP-derived bucket for abuse prevention. The raw IP is not stored in the analytics aggregate table or in the event payload.

Daily aggregates are deleted after 90 days by the existing scheduled cleanup. The admin read endpoint is limited to 1–90 days and at most 6,750 possible fixed-dimension rows (90 × 5 event kinds × 15 routes).

Because records are aggregated, individual event attribution and individual deletion after aggregation are intentionally unavailable. This limitation is disclosed on the privacy page.

## Admin access

`GET /v1/admin/analytics/daily` is protected by the existing Cloudflare Access JWT verification and administrator allowlist. It returns only date, event type, route key and aggregate count. It does not return request payloads, referrers, tokens, or identity dimensions.

## Release requirements

- Isolated SQLite migration test verifies fixed dimensions, bounds, primary key, upsert behavior, immutable dimensions and 90-day cleanup.
- Gateway tests cover consent, exact payload shape, enum validation, rate limit, D1 errors, Access denial, bounded date query and absence of identity fields.
- OpenAPI, Preview migration verification and Production's SELECT-only migration preflight require migration 0009 and its table.
- The new migration is additive. It has not been applied to live Preview or Production D1, and the Worker has not been deployed by this source change.

## Remaining A12 work

- Add explicit, consented `assistant_open` and `support_open` hooks only where they add actionable aggregate insight; do not instrument text input or search queries.
- Define aggregate funnel/conversion events only after the relevant flow semantics and privacy review are documented.
- Add user-facing analytics export only if it can remain aggregate-only and Access-protected.
- No contact identity, lead scoring, cross-device tracking, session replay, advertising pixels, fingerprinting or user profiling is in scope.
