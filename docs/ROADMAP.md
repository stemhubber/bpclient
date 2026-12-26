# Roadmap

**Confirmed** items come from the agreed plan: [the handover, section 5](10-delivery/handover.md) and [pilot architecture, section 13](03-architecture/pilot-architecture.md). **Suggested** items are recommendations from code reviews and audits, not agreed with the owner. Only the owner changes priorities. The handover's step tables hold the "Done when" line for every task.

## Where things stand (26 December 2026)

- **Step 1 (foundations):** done, as pull requests #1 to #6 into `pilot`, reviewed with both skills, waiting for the owner to merge in order. #1 still fails the quality gate's coverage condition (the old screens have no tests): the owner accepts that or asks for screen tests.
- **Code review and quality gate:** PR #7, stacked on #6. GitHub's `check` and `quality` jobs pass on it.
- **Project documentation:** pull request from `pilot-docs`, stacked on #7.
- **Step 2:** registered as issues #8 to #12, not started.

## Confirmed plan

| Step | What | Needs |
|---|---|---|
| 2 | Order engine: `POST /orders`; `move`, `undo`, `pay`, `cancel` and `note`; `change`; reading rules; limits on fake orders | Nothing from the owner |
| 3 | Customer screens: menu, your order with "If it runs out", sending, the order page, the receipt | Step 2 |
| 4 | Staff: sign-in and roles (including Driver), the order board, one order, the minute signal and sound | Step 2 |
| 5 | Owner: setup and test order, menu editing, Today and Orders with export, QR codes made in the app | Steps 2 to 4 |
| 6 | The real Firebase project in Johannesburg, deploys, scheduled functions, real phones | Owner: project and billing card |
| 7 | Delivery | Owner: does the first shop deliver? |
| 8 | Switch from the old app: legal pages, company details, domain | Owner: lawyer, company details, domain |

The owner's open questions, with what to assume until they answer, are in [handover, section 6](10-delivery/handover.md).

## Owner actions waiting

1. **Check who can read `order-sys-ba469`** ([KNOWN-ISSUES.md](KNOWN-ISSUES.md), KI-01). Urgent, and separate from the build.
2. **Vercel's builds fail** on `main` (since at least 25 October 2026) and on every PR preview, because of ESLint warnings ([KNOWN-ISSUES.md](KNOWN-ISSUES.md), KI-05). Fixed for the pilot stack on `pilot-build-fix`; `main` stays broken until the owner brings a fix to it.
3. Merge PRs #1 to #7 in order, then the documentation pull request. For #1, accept the coverage shortfall or ask for screen tests.

## Technical debt

Confirmed debt, with the plan that removes it:

| Debt | Removed by |
|---|---|
| Browser writes and the MD5 admin check in the old app | Step 4 sign-in; step 8 switch |
| Order numbers counted in the browser | Task 2.1 |
| Old screens untested, with lint warnings that break a `CI=true` build | Step 8 (replaced, not fixed) |
| Unused `twilio`, `@vonage/server-sdk` and `react-chartjs-2` dependencies | Suggested: remove once `backend/` is retired |
| Hard-coded stores | Pilot shops in Firestore (step 5) |
| `api.qrserver.com` for QR images | Task 5.4 |

## Suggested (not agreed)

- Turn on source maps for the functions at runtime, so server errors point at the original files (ADR-006).
- Report a stopped rebuild watcher during `npm run dev` by starting the emulators asynchronously (KI-13), once Ctrl+C can be tested by hand on Windows.
- A SonarCloud dashboard, if the owner wants one; it needs an account ([ADR-005](decisions/ADR-005-pr-gate-and-quality-gate.md)).
- Update the GitHub Actions in `checks.yml` to versions that do not run on Node 20 (GitHub warned about them on the last run).
- Choose an end-to-end browser test tool before step 3's screens.
