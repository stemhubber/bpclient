# Implementation roadmap and backlog

> The agreed plan is now [the handover](handover.md); the current state and debt are in [ROADMAP.md](../ROADMAP.md). This October roadmap is background.

> **Superseded, 22 December 2026.** The build order is in section 13 of [pilot-architecture.md](../03-architecture/pilot-architecture.md), and the tasks are in [handover.md](handover.md).

Effort: XS <2 days, S 2–5 days, M 1–2 weeks, L 2–4 weeks. Relative planning only; revise after spikes. Critical dependency: no production data or account changes until owner confirms scope.

| ID | Objective / why | Dependencies | Acceptance and tests | Risk / effort / MVP block |
|---|---|---|---|---|
| BP-001 | Customer/merchant discovery and scope decisions | Owner and pilot access | Interview notes, workflow maps, confirmed MVP/payment/roles | High / M / Yes |
| BP-002 | Inventory production Firebase, SMS, hosting and data read-only | Account owner access | Verified project/deploy/rules/billing/data map; secrets never displayed | Critical / M / Yes |
| BP-003 | Approve data model and Firebase-vs-SQL spike | BP-001/002 | Rules emulator + atomic order spike; cost/complexity decision record | High / M / Yes |
| BP-004 | Establish clean isolated rebuild repo and CI baseline | BP-003 | Reproducible local setup, pinned runtime, CI test/build, no legacy changes lost | Medium / M / Yes |
| BP-005 | Identity, invitation, role membership and tenant rules | BP-003/004 | Owner/manager/kitchen matrix; two-tenant rules tests deny cross access | Critical / L / Yes |
| BP-006 | Business/location/menu persistence and onboarding | BP-005 | Owner can create/publish menu; validation and permissions tested | High / M / Yes |
| BP-007 | Order aggregate, server pricing, idempotency, payment state | BP-005/006 | Concurrent/retried requests create one accurate immutable order; domain tests | Critical / L / Yes |
| BP-008 | Kitchen queue, status history and recovery | BP-007 | Scoped real-time queue, valid transitions, actor/timestamps, offline state | High / M / Yes |
| BP-009 | Stable receipt and print/reprint | BP-007 | Snapshot totals/issued time stable after refresh; responsive print QA | High / M / Yes |
| BP-010 | Deterministic daily activity story | BP-007/008 | Golden data report, period/timezone/definitions disclosed, drilldown correct | High / M / Yes |
| BP-011 | Basic staff management and exports | BP-005/007 | Revocation immediate; owner export reconciles; audit records | Medium / M / Pilot desirable |
| BP-012 | Scoped images and profile editor | BP-005/006 | Storage rules/file validation and failed-upload recovery | Medium / S / Optional |
| BP-013 | Integration selection and sandbox implementation (SMS/gateway only if approved) | BP-001/002, legal decision | Provider sandbox, idempotent events, price/failure documented | High / M / No unless selected |
| BP-014 | Security/privacy/operational readiness | BP-005–013 | threat review, restore drill, incident runbook, legal review, cost budget | Critical / M / Yes |
| BP-015 | Merchant pilot and controlled cutover | BP-014, migration decision | Pilot checklist, order/receipt reconciliation, owner feedback and rollback | High / M / Yes |

## Milestones and release gates

1. **Scope gate:** owner confirms target customer, payment semantics, roles, data need and architecture.
2. **Foundation gate:** emulator proves authentication, tenant rules and atomic idempotent order creation.
3. **Workflow gate:** merchant can accept/prepare/complete, issue receipt and reconcile report against golden examples.
4. **Pilot gate:** production configuration, backups, exports, support and legal documents reviewed; no unresolved critical security issue.
5. **Expansion gate:** pilot data and interviews justify next capabilities; do not add broad feature set automatically.

Independent work before approval: more owner/customer interviews, account/data inventory, legal business facts, receipt visual review. Do not start schema migration or live provider changes until data ownership and environment are confirmed.

## Migration and cutover plan

1. Inventory collections (`orders`, `users`, `store_products`, `visits`, `reviews`, `alerts`), Storage objects, IDs, timestamps, merchant ownership, payment/receipt fields and current data volumes using read-only access.
2. Obtain merchant/business authority for export and define which historical records are needed. Never assume every hardcoded example is production data.
3. Build mapping and data-quality report; normalize money/store IDs/time; identify duplicate item-order rows, orphan users, invalid states and missing receipt data.
4. Export encrypted source snapshot; verify counts/checksums and retention/access. Keep immutable original backup.
5. Transform on a copy; validate per-business counts, order item totals, sample receipts and report totals. Quarantine ambiguous records.
6. Pilot with one consenting business and a cutover date; migrate only approved records. Avoid prolonged dual writes.
7. Keep old system read-only for agreed rollback window; reconcile all accepted orders and receipts; rollback to old intake only if new service cannot reliably accept orders.
8. Post-pilot export, restore and deletion checks; document retention and close old provider/credential paths only after owner approval.
