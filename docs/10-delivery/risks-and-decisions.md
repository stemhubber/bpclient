# Risks and decision records

> All decisions, including these ADRs, are indexed in [DECISIONS.md](../DECISIONS.md) (22 December 2026).

## Unresolved risks/assumptions

| ID | Unknown / assumption | Impact | Owner action |
|---|---|---|---|
| D-01 | Which merchants currently use BitePilot and what production data exists? | Cutover, privacy, migration and continuity | Confirm active businesses and authorize read-only account inventory |
| D-02 | Is order taking staff-entered, public web, or both for pilot? | UI/API/domain scope | Select one coherent customer journey |
| D-03 | Is BitePilot only recording in-store payment or processing/settling funds? | Payments, law, cost, reconciliation | Confirm payment role and provider if any |
| D-04 | Are customers and merchant staff expected to authenticate by SMS? | Security, cost and onboarding | Approve identity model after interviews |
| D-05 | Should data remain on current Firebase project/region? | Architecture and migration | Confirm ownership, billing, data location and active rules |
| D-06 | Should receipt be receipt only or tax invoice for VAT vendors? | Legal and document design | Confirm with tax advisor and counsel |
| D-07 | Is inventory in pilot a simple stock count or recipe/ingredient management? | Scope and correctness | Validate with pilot owner; default defer ingredient depletion |
| D-08 | Company identity, operator role, service terms, support/security contacts | Legal publishing | Provide business details for qualified review |

## ADR-001 — Keep BitePilot separate from Webilo

- **Context:** Same owner, different products, distinct codebases, users and business responsibilities.
- **Options:** merge apps/data; shared auth/services; separate product with a contextual link; no connection.
- **Decision:** preserve separate identity, code, databases, deployment and roadmap. A Webilo page may link to a BitePilot landing page if customer discovery supports it.
- **Rationale:** no shared login or data requirement evidenced; link achieves discovery with lowest coupling.
- **Consequences:** BitePilot must have its own terms, support, deployment and account lifecycle.
- **Revisit if:** measurable customer need demonstrates shared identity or workflow and benefits outweigh privacy/operational coupling.

## ADR-002 — Modular monolith on current Firebase family for pilot (proposed)

- **Context:** app already uses Firestore and needs real-time order views; team appears small; current client-first trust model is unsafe.
- **Options:** Firebase client only; Firebase plus trusted functions; new relational API; distributed services.
- **Decision:** propose Firebase Auth/Firestore with trusted function mutations and strict rules, contingent on spike and billing/project review.
- **Rationale:** lowest migration/operations shift while centralizing invariants. Avoid adding infrastructure before workload evidence.
- **Consequences:** vendor coupling; read costs and rules complexity must be managed; Blaze needed for functions.
- **Revisit if:** emulator/rules spike is too complex, relational reporting dominates, or measured cost/scale invalidates approach.

## ADR-003 — Deterministic business narratives

- **Decision:** summaries are computed from explicit aggregates and expose period/source/definition; AI is not required for arithmetic or MVP narrative.
- **Revisit if:** pilot shows a clear language task requiring AI and privacy, factuality, fallback and cost can be controlled.

## ADR-004 — Receipts are persisted snapshots

- **Decision:** receipt is generated from immutable accepted order snapshot; reprint preserves issue data; tax-invoice mode remains off until merchant/legal configuration supports it.
- **Revisit if:** confirmed tax/accounting workflow requires corrected document versioning or another representation.
