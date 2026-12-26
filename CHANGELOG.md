# Changelog

Meaningful changes, newest first. Pilot work lands on the `pilot` branch stack and is listed under **Unreleased** until it reaches the live site. Add an entry with each meaningful change.

History before the pilot is in `git log main`, from the first commit on 12 May 2025. It is not summarised here, to avoid guessing at it.

## Unreleased (`pilot` branch stack, 22 December 2026)

### Infrastructure

- Firebase emulators with project `demo-bitepilot`, and one command, `npm run dev`, that installs, builds, starts the emulators with sample data, and starts the app (task 1.1, PR #2).
- Server functions in `functions/` (Node 22, `africa-south1`), with the shared order rules bundled in by esbuild (task 1.2, PR #3).
- Sample data: two made-up shops, all four roles, 14 orders covering every step. `npm run reset` reloads it and prints a fingerprint (task 1.4, PR #5).
- `npm run check` runs every check; GitHub runs it on pull requests. `scripts/deploy.sh` is written and not run (task 1.5, PR #6).
- `npm run quality`, a SonarQube-style gate on new code, also run on GitHub for pull requests (`pilot-1-6-quality`).

### Security

- `firestore.rules` and `storage.rules` refuse everything, for the new project only (task 1.1).
- Local runs and tests use the emulators; only production builds or `REACT_APP_FIREBASE_TARGET=live` reach the live project (task 1.1).
- The PR gate needs a code review, the quality gate and the pre-PR review for the exact commit, and refuses pull requests into `main` (`pilot-1-6-quality`).
- Checkout no longer shows raw Firestore or network errors to customers (baseline review fixes).

### Features

- New shared order rules in `src/domain`: steps for collect and delivery, sizes, delivery areas and fees, opening hours across midnight, "If something runs out", money owed back (task 1.3, PR #4).

### Fixes

- Vercel's builds no longer stop on ESLint warnings in the old screens; `npm run check` builds with `CI=true`, as Vercel does (issue #13, `pilot-build-fix`).
- Baseline (PR #1): one Firestore document per order, written as a whole; totals in cents; the order listener scoped to one store; receipts timed from the order; checkout always uses the store in the address.
- Task 1.3 review fixes:
  - a change sent with a text line number was never counted;
  - a last delivery time of 20:00 refused orders at 20:00:15;
  - an all-day shop with a last time of 00:00 refused every delivery;
  - the 20-per-item limit could be passed by splitting lines.
- Task 1.4 review fixes: a reset during `npm run dev` no longer makes the emulator reload the function; the app starter reports a failure to start.
- Task 1.5 review fixes: the Git Bash path on Windows; `--live` refuses with a reason when nobody can type the project ID.

### Breaking changes

- `npm start` now uses the emulators, not the live project. Set `REACT_APP_FIREBASE_TARGET=live` to reach the live project on purpose.
- `npm run deploy` runs the pilot release script instead of publishing to GitHub Pages.
