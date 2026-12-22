# Component reuse matrix

Reuse at product level does not mean importing existing code or its dependencies. Confirm all source/asset ownership and third-party license terms before shipping retained assets.

| Area | Classification | Rationale / next step |
|---|---|---|
| BitePilot logo, green identity, welcoming copy, local-business tone | Reuse design/behavior; audit source asset license | Preserve recognition; centralize palette/type/spacing; get owner approval on screenshot/token reference |
| Welcome, storefront, menu cards | Reuse after refactoring or recreate cleanly | Useful flows; route/data state currently coupled in app root and store data partly hardcoded |
| Kitchen grouping, statuses and confirmation interaction | Reuse behavior, rewrite implementation | Keep familiar work queue; enforce state machine, location ownership, actor audit and real-time scoping |
| Receipt layout and print CSS | Reuse visual design, rewrite source data flow | Keep recognizable paper receipt; use persisted immutable snapshot, exact currency/quantities and reprint path |
| Business summary/story vocabulary | Reuse product concept, verify every calculation | Keep readable explanatory text, but recalculate from defined aggregates and link to supporting records |
| `StatsController` calculations | Reuse only business rules after verification | Store filtering, type and revenue definitions are inconsistent; write tests against manual examples first |
| `Order` / `Product` models | Do not reuse as schemas | Loose constructor defaults, IDs, totals and order grouping do not support reliable transaction invariants |
| `ProductsService` Firestore access and local cache | Reuse only after refactoring | Some useful store-scoped query ideas; cache invalidation, mutable fields and direct client writes need redesign |
| `AdminAuthWrapper`, MD5 codes, sessionStorage identity | Do not reuse | Browser-held secret and role gating are not security boundaries |
| OTP/server code | Business need only; rewrite | Existing code has in-memory OTP, weak generation, no attempt limits, duplicate server copies and response-shape mismatch |
| Stock ingredient parsing | Requires investigation; do not reuse for stock deduction | Description parsing is not a recipe/unit model; may be a useful UX prompt only |
| File upload/gallery UI | Reuse behavior after security review | Validate Storage rules, paths, file type/size, deletion and ownership; current untracked files need owner review |
| Offline status indicator | Reuse visual behavior, improve semantics | Connectivity banner is useful but not offline queue/sync correctness |
| Framer Motion and Chart.js | Keep only if they support usable interactions | Existing dependencies; motion must respect reduced-motion and charts need accessible equivalents |
| Third-party hosted food images, success GIF, QR image endpoint | Do not rely on without rights/privacy review | External uptime, licensing, tracking and exposure concerns; replace with owned/consented assets and local QR generation if needed |
| Hardcoded merchant examples/customer content | Data inventory, not production seed | Verify owner permissions and current data purpose before migration or public display |

## License/security gate

No dependency license scan or asset provenance audit was performed. Before reuse, inventory licenses from lockfiles/packages and verify brand, food photography, user-uploaded and externally linked asset rights. Never migrate the local `.env` or credentials into docs/source control. Preserve data only after confirming merchant ownership and export permission.
