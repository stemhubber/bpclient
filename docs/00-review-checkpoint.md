# Review checkpoint

**Prepared:** 25 October 2026. **Decision state:** pending owner review. No rebuild implementation has started.

## Recommendation at a glance

- **Preserve at product level:** fast, human-readable merchant activity summaries; the green BitePilot identity and compact local-business feel; customer order flow; simple order cards and status groupings; receipt presentation; direct kitchen handling; manager features for menu, stock, profile, alerts, reviews, team, and help.
- **Rebuild:** identity and authorization, tenant-scoped data access, order and payment semantics, data model and validation, backend boundaries, analytics correctness, receipt record/reprint behavior, tests, environments and deployment configuration.
- **Reuse selectively:** visual reference and copy tone; verified calculations and workflow rules after tests; product names, menu content and historical activity only after ownership, quality and migration decisions. Recreate components cleanly where UI is valuable but implementation is entangled.
- **Deprecate or defer:** MD5 access codes, sessionStorage as authorization, unauthenticated OTP implementation, per-item order documents as the core order record, client-computed order totals as authoritative, global unbounded order listeners, speculative promotions, AI analytics, payment processing and multi-branch features until pilot evidence supports them.

## Proposed pilot product

Single-business, single-location operations for a small takeaway, food stall, home kitchen or cafe: owner/staff login and setup; menu availability and price; customer order submission with clear payment method/status; kitchen queue with validated transitions; reprintable, stable receipt; daily activity summary based on persisted facts; exportable records; recovery states for network and printing problems. Start with in-store/cash/manual settlement if that matches pilot operations. Do not claim that an order is card-paid if BitePilot did not process or reconcile the payment.

## Architecture direction

Use a **modular monolith**. First choice for a controlled pilot: React frontend plus Firebase Authentication, Firestore and a small set of Cloud Functions/HTTP endpoints for privileged mutations, hosted in one Firebase project. Keep client data reads tenant-scoped by rules, and route price validation/order creation/status changes/role checks through tested server-side code where invariants require transactions. No microservices, Kubernetes, shared Webilo backend, or shared product identity. Keep a provider interface for SMS; select or retain a provider only after live account/sandbox validation and cost comparison. Reconsider PostgreSQL if reporting, transactional complexity, tenant policy or exports make Firestore materially costly to maintain.

This is a recommendation, not a final stack decision. It minimizes migration and operational novelty because the current app already uses Firebase; the critical change is to establish actual identity, authorization, rules, domain ownership and server-side invariants.

## Largest risks

1. **Critical — access control:** manager route protection runs in the browser and can be bypassed; MD5 is computed in client code, sessionStorage is trusted, and the OTP fallback appears mismatched with its response shape. Firestore security rules were not found in the tracked repo.
2. **Critical — tenant isolation and data exposure:** the app listens to the entire `orders` collection and filters in the browser. Security rules and deployed settings are unknown.
3. **High — lost/duplicate/incorrect orders:** cart total and order creation are client-driven; one order is written per item; failures are logged and swallowed; UI treats a truthy empty array as success; order number is a process-local count/time composite.
4. **High — false analytics:** store IDs are mixed as numbers and JSON strings; one stats path reads whole collections and counts across businesses; revenue ignores void/refund/payment reconciliation and aggregation meaning.
5. **High — integration/deployment uncertainty:** there are multiple ignored local backend implementations and `.env` files; client calls an external Render host; deployed state and credential validity were not tested.
6. **High — receipts and records:** receipt values are reconstructed from volatile route state, timestamp is render time, customer may be null, and no tax-invoice qualification or durable reprint route is evident.

## Effort and cost envelope

Relative planning estimate for one experienced full-stack engineer with product-owner availability: discovery decisions 1–2 weeks; foundations/auth/tenant/data 2–4 weeks; order/kitchen/receipt 3–5 weeks; manager essentials and activity summary 2–4 weeks; hardening/pilot 2–4 weeks. **Total: roughly 10–19 engineer-weeks**, excluding customer research delays, legal review, content migration surprises, and major hardware integrations. A solo part-time schedule will take longer. Validate estimates during the first two implementation spikes.

Infrastructure cannot be priced accurately before usage, region, Firebase billing state, image volume, SMS volume and retention are known. Firestore lists daily no-cost quotas of 50,000 document reads, 20,000 writes, 20,000 deletes and 1 GiB stored for the qualifying database; Functions require Blaze billing and can accrue other Google Cloud charges. Set budget alerts and spend controls before deployment. Twilio's current South Africa page lists outbound SMS at **US$0.1355 per segment**, plus possible carrier fees and number costs; this makes OTP or notifications a real per-use cost and a strong reason to measure sign-in and notification volume. No fixed monthly estimate is approved yet. See [research register](02-research/research-register.md).

## Approval decisions before implementation

1. Confirm the pilot customer type and whether BitePilot's first coherent workflow is customer QR/web orders, staff-entered orders, or both.
2. Confirm settlement model for the pilot: record cash/manual/in-store payment only, or integrate a named gateway. Existing code does not demonstrate gateway processing.
3. Confirm roles: owner, manager and kitchen staff; and whether SMS OTP is a required sign-in method or an optional account recovery channel.
4. Confirm whether the current Firebase project/data must be preserved and whether any existing merchants/orders are live and must be exported/migrated.
5. Approve the recommended Firebase modular monolith direction, subject to a rules/emulator spike and billable account review.
6. Confirm brand/token direction from design audit; no redesign is proposed.
7. Provide company/operator legal details and actual merchant contract model before legal drafts can become publishable documents.

## What was and was not verified

Source files and Git metadata were inspected. `npm.cmd test -- --watchAll=false --runInBand --verbose` **failed**: the only discovered suite, `src/App.test.js`, contains no test (`Your test suite must contain at least one test`). The production build **compiled successfully with ESLint warnings** using a separate `%TEMP%` output path, leaving the existing `build/` directory untouched. Warnings include loose equality, unused variables, missing React effect dependencies and an anonymous default export. CRA also reports Browserslist data 18 months old. The build reflects the current dirty worktree, including pre-existing owner edits. `npm` PowerShell script invocation was blocked by execution policy; using `npm.cmd` avoided that. No production Firebase, Render, SMS provider, payment, mail, browser UI, or live merchant data was accessed.
