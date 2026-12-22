# Learnings and engineering principles

> Verified technical learnings from building the pilot are in [LEARNINGS.md](../LEARNINGS.md). This file keeps the October product lessons and principles.

## What the existing implementation taught us

- A small owner-facing suite that joins ordering, kitchen work, customer receipts and readable stats has a coherent product shape.
- Store-specific brand, founder voice, local food imagery and celebratory tone are real product assets; preserve them with a cleaner implementation.
- Real-time updates and fast status interaction are useful concepts, but broad listeners and browser-side filtering create privacy/cost risks.
- A visible access-code gate can improve the feeling of privacy without providing authorization; UI access must never substitute for identity, membership and rules.
- Iterating quickly produced useful surfaces (menu, stock, team, alerts, reviews) but collection semantics and responsibilities have not kept pace with feature growth.
- Analytics copy feels valuable only when its number and period can be traced to records. Deterministic calculations should precede generated prose.
- Receipt printing is a product workflow, not a decorative screen; stable issue time, durable access and recovery need domain design.
- Offline indication is useful; offline mutation support is a separate and much harder promise.

## Principles for the rebuild

1. Keep domain rules in a small number of testable server/domain modules.
2. Use transactions and idempotency for order creation; preserve audit history for consequential changes.
3. Treat merchant boundaries as the main authorization invariant.
4. Make business stories deterministic, inspectable and honest about sample size.
5. Separate order state from payment state and payment settlement from order value.
6. Introduce abstractions around real provider change points (auth/SMS, storage, payments), not every function.
7. Prefer a single deployment and simple recovery model until traffic/team shape proves otherwise.
8. Pilot the kitchen and receipt on the devices businesses actually own before adding hardware-specific support.
9. Learn from owners before committing to inventory, subscriptions, marketing automation or AI.
10. Keep BitePilot/Webilo separate; a link may connect their discovery experiences without coupling their runtime.
