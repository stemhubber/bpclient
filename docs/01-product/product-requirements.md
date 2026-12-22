# Product requirements and MVP

## Vision and positioning

**Proposed vision:** BitePilot helps independent South African food businesses take and fulfill orders, keep a dependable kitchen rhythm, and understand recent business activity through clear, grounded summaries.

Position as a lightweight food-business operations companion. Avoid claiming full POS, card processing, accounting, tax compliance or inventory control until those capabilities exist and are validated.

## Target segment and evidence

Source copy and hardcoded demo content point to local food stalls, home kitchens, takeaways and small restaurants. This is a **segment hypothesis**, not validated customer research. Interview at least 5–8 varied owner/operators plus 2–3 kitchen staff before committing to deeper stock, printer, table service or payment work. Ask owners to walk through one recent busy service and a failed order/print/network event.

## Jobs to be done

1. When customers want to order, show current items and prices and capture their request accurately.
2. During a busy service, make new work visible to the kitchen and let staff move each ticket through a clear lifecycle.
3. When an order is complete, give the customer a trustworthy receipt and a way to revisit it.
4. At close or between shifts, help an owner understand orders and sales evidence without making unsupported claims.
5. When connectivity or printing fails, make the state clear and support safe retry without duplicate orders.

## MVP roles and permission outline

- **Owner:** controls business profile, staff invitations, menu, orders and reports for the business; exports records and manages account.
- **Manager:** operates menu/orders and basic reports within assigned business; sensitive account/owner operations require owner.
- **Kitchen staff:** sees kitchen tickets and changes permitted preparation states; no customer export or billing configuration.
- **Customer:** views public menu and submits an order; reads only a receipt/order status they are authorized to access.
- **Platform support:** no routine content access. Break-glass support requires explicit purpose, short-lived access, audit and owner notice.

Roles are proposed and require owner confirmation. Tenant membership must be server/rule-enforced, not inferred from UI.

## Functional requirements

### Setup and menu

- Create one business and first location; capture legal/trading name, contact, timezone, currency (ZAR for pilot assumption), opening status and receipt identity.
- Owner adds, edits, hides and reorders menu items with name, description, price in integer cents, availability and optional image.
- Public menu reflects published changes; malformed or stale price/availability is rejected safely.

### Order and kitchen

- Customer/staff submits one order aggregate containing item snapshots, quantities, selected options, note, location and requested fulfillment mode.
- Server validates the tenant, current menu price/availability, quantity limits and total; the client cannot set authoritative merchant, price, order/payment state or actor.
- Submission has an idempotency key so retries return the same order, not duplicates.
- Kitchen view is location-scoped and ordered by accepted time; allowed transitions are `accepted → preparing → ready → completed`, with cancellation/void rules to be agreed and audited.
- Each transition stores actor, timestamp and reason when required. Invalid transitions return a useful error and do not silently change state.

### Receipt and insights

- Persist immutable receipt snapshot after order acceptance; render HTML and browser-print layout from the same snapshot.
- Receipt includes business identity, receipt/order number, issue timestamp, item descriptions/quantities, subtotal/discount/tax only when explicitly configured, total, payment method/state and customer information only when necessary.
- Daily summary reports accepted/completed/cancelled orders and gross order value with named definitions. Label period and timezone; distinguish order value from settled revenue.
- Story copy is deterministic and derived from source aggregates. No invented reasons, forecasts or causal claims. Each insight can reveal the period, filter and calculation.

### Reliability/accessibility

- Loading, empty, offline, retryable error, permanent validation error and success states are defined for submit, kitchen, print, menu edits and reports.
- A disconnected client never says a write succeeded until server acknowledgement; retry preserves idempotency.
- Keyboard access, visible focus, minimum contrast, screen-reader labels, reduced motion and narrow-device layouts are release criteria.

## MVP boundary

**Include:** single business/location; owner and staff memberships; menu CRUD; public menu/order submission; in-store/manual payment record; kitchen queue/status history; stable digital/printable receipt; daily activity summary; exportable orders/receipts; minimal audit trail; backup/restore and production observability.

**Defer:** card payment processing, refunds and settlements; full ingredient inventory/recipes; multi-branch reporting; advanced customer CRM/loyalty; promotional SMS; reviews; AI-generated insight; OCR auto-publishing; table plans/split bills; hardware-specific thermal printer integration; subscriptions until pricing and service model are confirmed.

**Out of scope:** merging BitePilot and Webilo identity, database or deployment; building a generalized marketplace; replacing accounting/tax software; holding card data; enterprise microservices.

## Success measures to validate with pilot

- Time from business setup to first valid menu and test order.
- Order capture error/duplicate rate and time to acknowledge an order.
- Median accepted-to-ready time (only when timestamps are complete).
- Receipt availability/reprint success and print failure recovery.
- Daily summary correctness against a manually reconciled sample.
- Weekly active owner/staff and continued use after 4 weeks.
- Support incidents per active location and cost per order/SMS.

Set numeric pilot thresholds after baseline observation with owners; do not select targets from invented usage.
