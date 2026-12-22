# Conflicts

Overlaps between branches, contradictions between documents, and clashing assumptions, with how each was resolved or who decides. Never settle a conflict by picking one side without understanding both. A conflict about architecture goes to the owner.

## Open

| ID | Kind | What | Who decides |
|---|---|---|---|
| C-01 | Architecture, by design until step 8 | The old app writes from the browser to `order-sys-ba469`; the pilot allows only server writes. Both live in one codebase | Settled by the plan: the old screens stay until the step 8 switch (handover, rule 7). Do not add browser writes to new code |
| C-02 | Documents | The October planning set in `docs/01-...` to `docs/09-...` describes proposals, some now superseded (for example a `/v1/businesses` API in `04-api`, where the pilot uses `/shops/{id}/...` routes, and test results from before the baseline) | Settled: the newer document wins. The handover and pilot architecture win for the plan; ARCHITECTURE.md, TESTING.md and KNOWN-ISSUES.md win for the current code. Superseded files carry a note at the top |
| C-03 | Shared files | `docs/10-delivery/handover.md` (section 9 table), `README.md`, `CHANGELOG.md`, the coordination files and `scripts/check.mjs` change in most branches | Merge them by hand, keeping both sides' rows and entries |

## Resolved

| ID | Date | What | Resolution |
|---|---|---|---|
| R-01 | 22 Dec 2026 | Handover table: `pilot-1-5-checks` added "#6" to the 1.5 row, while `pilot-1-6-quality` added a row below it | Kept both, in merge `50fc529` |
| R-02 | 22 Dec 2026 | `scripts/dev.mjs` changed in tasks 1.2 and 1.4 (watcher, sample data) | Merged cleanly; the review fixes were made in 1.2 and merged up |
| R-03 | 22 Dec 2026 | Review suggestion: forbid a staff swap when the customer chose "Leave it out" | Not changed: pilot architecture, section 7a, lets the kitchen see the choice and decide |
