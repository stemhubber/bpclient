# Testing

What exists, how to run it, and what is still missing. The counts are from runs on 22 December 2026 at the top of the branch stack (`pilot-1-6-quality`). The October test plan, with layers not built yet, is in [09-quality/testing-and-operations.md](09-quality/testing-and-operations.md).

## Commands

| Command | Runs | Time here |
|---|---|---|
| `npm run check` | Everything below except the quality gate. Lists every result at the end. The check that counts | About 5 min |
| `npm test` | App tests (Jest, watch mode). `npx react-scripts test --watchAll=false` runs them once | 1 min |
| `npm run test:functions` | Builds the functions bundle, then the server tests | 20 s |
| `node --test tests/tools/*.test.mjs` | The PR gate's tests | 20 s |
| `npm run quality -- --base <branch>` | The SonarQube-style gate on the branch's new code, with the tests and coverage | 1 min |
| `npm run reset` | Reloads the sample data into running emulators, and prints a fingerprint (`0b81159a6a0a47d4` today) | 10 s |

`npm run check` builds into a temporary folder, so `build/` is never overwritten. It builds with `CI=true`, as Vercel does, so any ESLint warning fails the check ([LEARNINGS.md](LEARNINGS.md)).

## What exists

| Suite | Where | Count | Covers |
|---|---|---|---|
| Order rules | `src/domain/*.test.js` | 195 | Every allowed and refused step for collect and delivery, midnight closing, Johannesburg dates, sizes, fees, areas, last delivery times, item changes and money owed, limits, the old checkout's rules, and `toLegacyRows` |
| Project switch | `src/services/firebase.test.js` | 3 | Local runs and tests use `demo-bitepilot` and the emulators; only a production build or `REACT_APP_FIREBASE_TARGET=live` reaches the live project |
| Shared price cases | `src/domain/prices.test.js` and `functions/test/prices.test.js` | (in the counts) | The same cases ([price-cases.json](../src/domain/price-cases.json)) in the app and against the server bundle |
| Server | `functions/test/*.test.js` | 27 | `/health`, the 404 form, the bundled rules, the sample data (every step present, no personal details on orders, removal dates) |
| Rules | `tests/rules/refuse-all.test.mjs` | 17 | 8 kinds of person against 20 paths covering every planned collection, plus Storage: everything refused |
| PR gate | `tests/tools/pr-gate.test.mjs` | 13 | All three passes needed, matched to commit and base; no pull request without a base or into `main` (any spelling); `gh api` and flag forms; flags inside quoted text ignored; launchers such as `env` caught |

App tests: 198 in total. All suites passed on 22 December 2026. The rules tests ran on other ports, because another project held the default ones ([LEARNINGS.md](LEARNINGS.md)).

**Not tested at all:** the old screens. There are no component tests and no browser runs; `src/App.test.js` was removed in the baseline because it held no test. The deploy script beyond its early refusals, `npm run dev`'s Ctrl+C and watch-reload behaviour, and anything against a real Firebase project are not tested either.

## What every change must do

- **Run `npm run check` and the quality gate** before a pull request (the [pre-PR review](../.claude/skills/pre-pr-review/SKILL.md)).
- **Add a test that fails without the change** for every rule, fix or route. The review skills ask for this; the quality gate wants at least 80% coverage of new lines and branches.
- **Never skip, delete or loosen a test** to get a pass, and never add a coverage exclusion without the owner.
- **Money and steps:** test with exact cents, and with the computer on another time zone when dates are involved. In PowerShell, set `$env:TZ` first; Git Bash mangles the value.
- **Rules:** every new collection gets reading rules and a test that tries each role, another shop's member, a removed member and a stranger (task 2.4).
- **Never** let a test reach a live project. Mock `firebase/*` in app tests, and use the emulators with `demo-bitepilot` for server and rules tests.

## Critical journeys

These must never break. Today they are checked only at the level of the rules; the screens are not tested.

1. A customer orders from a shop's menu: the prices and fee come from the shop's data, and a wrong total gives `MENU_CHANGED` (`quoteOrder`).
2. An order moves through its steps, one at a time, and a stale screen gets `ORDER_MOVED` (`move`).
3. Something runs out: leaving out or swapping never raises `dueCents` (`applyChange`).
4. A cancelled or reduced paid order shows the money owed back, and never pays it twice (`withMoney`).
5. Old printed QR links `/store/{id}` and `/menu/{id}` reach the right shop. Not tested.

## Recommended next tests (not built)

These come from the handover's "Done when" lines, so they are planned, not invented:

- **2.1:** 20 orders at once get 20 different numbers, and a repeated key gives the same order.
- **2.2:** two staff moving one order at once: one wins.
- **2.4:** a reading-rules matrix for every collection.
- **3.x:** screen tests for a lost connection (no false success, no second order).
- **5.4:** old QR addresses.

End-to-end browser tests are proposed in the October plan, and no tool has been chosen.
