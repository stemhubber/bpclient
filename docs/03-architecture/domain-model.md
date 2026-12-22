# Proposed domain model

> **Superseded for the pilot, 22 December 2026.** The records to build are in section 4 of [pilot-architecture.md](pilot-architecture.md). The rules in "Invariants" below still apply.

This is a pilot proposal derived from observed flows. Entity details marked TBD need product/business confirmation before migration.

## Core entities

- **Business**: `id`, trading/legal display name, contact, timezone, currency, publication/open state, receipt profile, created/updated timestamps. Owner-controlled settings.
- **Location**: `id`, `businessId`, name/address/contact, service hours, open state. Pilot can support exactly one location but retains a clear boundary.
- **User**: provider identity subject and minimal profile. Authentication identity is distinct from merchant membership.
- **Membership**: `businessId`, `userId`, role, optional location scope, invitation/active/revoked state, timestamps. Unique active membership per business/user.
- **MenuItem**: `businessId`, optional `locationId`, name/description, price in integer minor units, availability, image reference, sort order, version, audit timestamps.
- **Order**: stable ID/public reference, `businessId`, `locationId`, state, created/accepted timestamps, requested mode, note, customer reference/contact only when needed, idempotency key, currency, total snapshot, payment status/method, version.
- **OrderLine**: order ID, immutable item name/price snapshot, quantity, selected options/modifiers, line total. No dependency on future menu edits.
- **OrderEvent**: order ID, prior/new state, actor, timestamp, optional reason and idempotency/event key. Append-only audit history.
- **ReceiptSnapshot**: order ID, issue time, merchant profile snapshot, item/total/tax/payment data required by the agreed receipt type. Reprints render same issued record.
- **PaymentRecord** (pilot manual only): order ID, amount, method, state, recorder and timestamp. A future gateway adds provider reference, verified webhook event, refunds and reconciliation; never store PAN/CVV.
- **BusinessInsight**: preferably derived on demand from versioned aggregate calculations; if stored, include window/timezone, definition version, source aggregate IDs, generated time, and narrative/model version. No unsupported causal output.
- **AuditEvent**: security/administrative events with actor, business, action, target, time and limited metadata; redact personal content.

## Invariants

1. Every business-owned record has one business ID; every request establishes active membership before access.
2. An order's merchant, price and total are server validated and immutable snapshots after acceptance, except documented correction/void events.
3. Money is integer cents with explicit ISO currency; server-calculated totals equal line totals plus explicitly defined adjustments.
4. One idempotency key per caller/business action maps to one order result; duplicate submission returns the original result.
5. State transitions are centrally defined and append an event atomically with current order update.
6. Receipt issue timestamp and values are fixed when issued; correction produces a traceable replacement/credit document according to policy.
7. Menu and orders are tenant-scoped. IDs are opaque references, not authorization.
8. Analytics exclude cancelled/refunded/unpaid amounts according to named metric definitions; “sales” and “settled revenue” remain distinct.

## Lifecycle proposal

Order: `draft (client only) → accepted → preparing → ready → completed`; alternate terminal paths `cancelled` or `voided` with actor/reason. Payment state: `unpaid → pending → paid` or `failed`; refund state is a separate record. Manual `cash/in_store` recording is a staff assertion, not processor evidence. Exact names and allowed transitions need owner confirmation.

## Retention/deletion

No deletion/retention schedule can be finalized until legal/tax/accounting needs are reviewed. Use soft removal for menu items, anonymize customer data only where permitted, preserve business transaction records for merchant export and applicable retention obligations, and support tenant export/deletion workflows. Do not promise automatic erasure where statutory record retention applies. Backups need a documented expiration window and deletion propagation limits.
