# Target architecture recommendation

> **Superseded for the pilot, 22 December 2026.** Follow [pilot-architecture.md](pilot-architecture.md). This page remains as the reasoning behind choosing Firebase.

## Options

| Option | Strengths | Costs/risks | Assessment |
|---|---|---|---|
| Retain Firebase client-first SPA and harden rules only | Lowest deployment change; real-time listeners; managed auth/storage | Complex invariants become easy to bypass if rules mirror client logic; current identity/rules absent; reporting queries risk high read cost | Not sufficient alone for financial/order invariants |
| Firebase modular monolith with trusted functions | Reuses Firebase; managed auth/hosting; server transactions for order/state; small operations surface | Blaze billing, cold start/runtime and rules/function testing; vendor coupling | **Recommended pilot direction**, conditional on rules/emulator spike and cost/billing approval |
| Managed PostgreSQL API + React | Strong relational constraints, transactions, reporting, portable domain | New hosting, auth, deploy, backup and real-time delivery decisions; migration from Firestore | Revisit if domain/reporting complexity outweighs Firebase simplicity |
| Split microservices/event platform | Independent scaling and ownership | Operational overhead, more deployments, tracing/retry complexity; no workload evidence | Reject for current team/stage |

## Proposed modules

1. **Identity and membership** — managed sign-in, invitations, roles, revocation.
2. **Business setup and menu** — business/location/profile/menu CRUD and publication.
3. **Ordering** — validation, idempotent creation, immutable line snapshots, payment method/state.
4. **Kitchen** — scoped queue, state transitions, timestamps, audit.
5. **Receipts** — stable rendering/print and export from stored snapshot.
6. **Activity reporting** — deterministic aggregates and explanation metadata.
7. **Media and notification adapters** — scoped object storage and narrowly authorized SMS/email.

Modules live in one codebase/deployment; UI components do not write around domain services.

## Data and trust boundaries

React client handles display, draft cart and requests. Firebase Authentication establishes identity. Firestore rules deny by default and check active membership plus tenant scope for direct reads. Trusted functions validate request shape, tenant, prices and lifecycle, use transactions/batches, enforce idempotency and record actor. Never trust browser totals, `storeId`, role, owner flag, status or receipt values. No card data storage. Credentials are server-side secret configuration, not frontend env values.

## Runtime, deploy and reliability

- One isolated BitePilot Firebase project/environment for dev, staging and production; project IDs and data must not be shared with Webilo.
- Use Local Emulator Suite for Auth/Firestore/Functions rules and integration tests. Cloud Functions require Blaze; budget alerts and spend controls are prerequisites.
- CI build/test and rules tests; deploy staging on reviewed changes; production release with migration/rollback record.
- Use structured logs with request/order IDs and no OTP, full phone, receipt contents or payment credentials. Error alerts focus on order writes, auth, and webhook/SMS failures.
- Back up Firestore and exercise restore before pilot. Export tenant data; record recovery point and recovery time objectives after business-owner discussion.
- Use short timeouts/retry only for idempotent operations; order create retries require idempotency keys. Real-time listeners are limited to active location/order window and unsubscribed on navigation.
- Keep integrations behind adapters; mock locally; sandbox before credentials; no provider call should block core kitchen operation unless it is the actual required payment authorization.

## Migration and portability

Capture existing collection fields and representative records using owner-approved, read-only exports. Map fields to canonical IDs/money/time/state. Reconcile counts, totals and orphan references before cutover. Unknown or invalid records remain quarantined, not silently coerced. See [migration plan](../10-delivery/implementation-roadmap.md).

## Open decisions

Confirm Firebase project ownership/billing/region, data location and whether historical production data exists. Test a rules+transaction vertical slice with intended merchant roles before committing. If role-aware query constraints and analytics remain awkward or read costs rise, compare PostgreSQL with measured use rather than migrating speculatively.
