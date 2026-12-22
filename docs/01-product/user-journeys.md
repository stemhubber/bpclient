# Core user journeys

All flows describe proposed rebuilt behavior, grounded in screens/components present in source. Confirm customer ordering mode and payment model before final contracts.

## Business onboarding

```mermaid
flowchart TD
 A[Owner signs in] --> B[Create business]
 B --> C[Set location, timezone, contact and receipt identity]
 C --> D[Add or import menu]
 D --> E[Preview public menu]
 E --> F[Place a test order]
 F --> G[Confirm kitchen and receipt]
 G --> H[Open business]
```

Acceptance: business is private until owner explicitly publishes; required details are validated; OCR imports remain drafts; the owner can recover from failed image/menu saves.

## Customer order and kitchen fulfillment

```mermaid
sequenceDiagram
 participant C as Customer
 participant M as Menu
 participant S as BitePilot service
 participant K as Kitchen
 participant R as Receipt
 C->>M: Browse published menu
 C->>M: Select items and options
 M->>S: Submit request + idempotency key
 S->>S: Validate tenant, availability, prices and total
 S->>S: Atomically persist order and kitchen ticket
 S-->>C: Accepted order reference
 S-->>K: New scoped ticket
 K->>S: Start preparation
 K->>S: Mark ready / complete
 S-->>R: Persisted order snapshot
 C->>R: View or print receipt
```

Acceptance: retrying a timed-out submit cannot create two orders; rejected requests show current menu/stock state; kitchen transition conflict explains the current state; customers cannot address another business's order by guessing an identifier.

## Kitchen shift

Staff opens a location-specific queue → sees new tickets visually distinct from in-progress tickets → checks item options and note → starts preparation → marks ready → completes handoff. A sound is supplementary, never the only alert. Reconnect shows latest ticket state and a connection indicator. Transitions are durable and attributed.

## Receipt and print recovery

Order accepted → receipt snapshot saved with fixed issue time → customer can view a stable URL/reference → print stylesheet hides navigation/actions → printer/browser failure leaves digital receipt available and a clear retry control. Reprinting does not mutate the receipt's issued timestamp or totals.

## Owner activity story

Owner opens summary → selects a date range → sees order count/value definitions and completion distribution → compares with a prior period only if comparable data exists → opens a supporting order list → exports reconciled rows. Each narrative has source period and metric; small samples produce neutral wording, not causal advice.

## Failure cases

- Offline submit: retain draft locally only if privacy policy and device-sharing behavior are approved; show “not sent” and explicit retry. Never show receipt prematurely.
- Menu changed during checkout: revalidate, show differences and request reconfirmation.
- SMS unavailable: do not create an authenticated session; offer recovery path without bypassing verification.
- Printing unavailable: provide digital receipt and retry; do not delete order.
- Permission revoked mid-session: stop scoped listeners, show access-lost state and sign out.
