# Decisions

Significant technical decisions, with where each is recorded. Only decisions with evidence in the repo are listed. Larger ones have their own record (ADR) in [decisions/](decisions/) or in an existing document.

Statuses: **Agreed** (in the handover or approved by the owner), **In effect** (built and in use), **Proposed** (written down, not yet approved or built), **Superseded**.

To add one: give the next ID, the date, the context, the decision, the alternatives, the reasoning and the trade-offs. Write an ADR file when the decision shapes more than one module or is hard to undo.

| ID | Date | Decision | Status | Record |
|---|---|---|---|---|
| ADR-001 | Oct 2026 | Keep BitePilot separate from Webilo (`smart-shop`): code, data, deployment | Agreed | [10-delivery/risks-and-decisions.md](10-delivery/risks-and-decisions.md) |
| ADR-002 | Oct 2026 | Stay on Firebase (Auth, Firestore, functions) with server-checked writes, rather than a new relational backend | In effect for the pilot | [risks-and-decisions.md](10-delivery/risks-and-decisions.md), [pilot architecture, section 2](03-architecture/pilot-architecture.md) |
| ADR-003 | Oct 2026 | Business summaries are worked out from records, not written by AI | Proposed | [risks-and-decisions.md](10-delivery/risks-and-decisions.md) |
| ADR-004 | Oct 2026 | Receipts are stored snapshots of the accepted order | Proposed | [risks-and-decisions.md](10-delivery/risks-and-decisions.md) |
| D-005 | Dec 2026 | Incremental hardening of this repo, reusing patterns from smart-shop, instead of a rewrite | Agreed | [10-delivery/engineering-plan.md](10-delivery/engineering-plan.md) |
| D-006 | Dec 2026 | A new Firebase project in Johannesburg for the pilot; `order-sys-ba469` is never touched | Agreed, project not yet created (owner, step 6) | [pilot architecture](03-architecture/pilot-architecture.md), [handover, section 6](10-delivery/handover.md) |
| D-007 | Dec 2026 | Only the server writes. Browser rules refuse all writes; old screens keep direct writes until step 8 | Agreed; refuse-all rules in effect | [firestore.rules](../firestore.rules), [handover, rule 4](10-delivery/handover.md) |
| D-008 | Dec 2026 | Money in whole cents; days in Africa/Johannesburg; errors as `{ code, message, details }` | In effect | [src/domain/](../src/domain/), [pilot architecture, section 5](03-architecture/pilot-architecture.md) |
| D-009 | Dec 2026 | Personal details live outside orders (`contacts`, `deliveries`), removed after 30 days; orders kept 5 years | Agreed; laid out in sample data | [pilot architecture, section 4](03-architecture/pilot-architecture.md) |
| D-010 | 22 Dec 2026 | The order rules live once, in `src/domain`, and are bundled into the functions with esbuild | In effect | [ADR-006](decisions/ADR-006-shared-rules-bundle.md) |
| D-011 | 22 Dec 2026 | Local work uses emulators with project `demo-bitepilot` and one command (`npm run dev`) | In effect | [firebase.json](../firebase.json), [scripts/dev.mjs](../scripts/dev.mjs) |
| D-012 | 22 Dec 2026 | Work goes in stacked pull requests into `pilot`, never `main`; the owner merges | In effect | [handover, rule 2 and section 9](10-delivery/handover.md) |
| D-013 | 22 Dec 2026 | `testerMode` stays `false` in `MenuManager.jsx` (owner's choice) | In effect | [handover, section 4](10-delivery/handover.md) |
| D-014 | 22 Dec 2026 | Pull requests need a code review and a SonarQube-style quality gate, recorded per commit; run locally rather than on a SonarQube server | In effect on `pilot-1-6-quality` | [ADR-005](decisions/ADR-005-pr-gate-and-quality-gate.md) |
| D-015 | 22 Dec 2026 | Choices the documents left open in task 1.3: "three or more items" counts quantity; cancelling needs a reason; with split hours a last delivery time applies only to its own opening; a last time counts until the end of its minute | In effect, open to the owner's review | [handover, section 9](10-delivery/handover.md), [src/domain/areas.js](../src/domain/areas.js) |

Open questions only the owner can answer (delivery, domain, company details, billing) are in [handover, section 6](10-delivery/handover.md) and [risks-and-decisions.md](10-delivery/risks-and-decisions.md). They are not decisions yet.
