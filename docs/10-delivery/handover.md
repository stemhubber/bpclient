# Handover: build the BitePilot pilot

**Written:** 22 December 2026. **For:** the session that builds the pilot. Read this page first, then the two documents it points to.

## 1. The job

Build BitePilot, an ordering app for small South African food shops, by following the [pilot architecture](../03-architecture/pilot-architecture.md). The [screens list](../05-design/screens.md) links every design and says which step builds it.

Work through steps 1 to 5 in section 5 below, one at a time. They run entirely on this computer. Steps 6 to 8 need things only the owner can provide.

**Read, in this order:** this page, the pilot architecture (all of it), then the designs for the step you are on. Older documents give background only.

## 2. Where things stand

- The existing app is React (Create React App) with Firebase in the browser. It is on Vercel and uses the Firebase project `order-sys-ba469`. Assume real shops use it.
- **Nothing in the pilot architecture is built.** There is no `functions/` folder, `firebase.json` or rules file in this repo.
- `src/domain/orders.js` has 13 passing tests. It is the starting point for the shared order rules.
- Installed here: Node 22, Firebase CLI 15, Java 21 (the emulators need it), GitHub CLI.

### The working folder has uncommitted work

`main` has changes that exist nowhere else. A new worktree or a fresh clone will **not** contain them. Work in this folder until they are committed.

| Files | What they are |
|---|---|
| `src/domain/`, `src/services/OrderService.js`, `src/views/AdminView.jsx`, `CheckoutPage.jsx`, `ReceiptView.jsx`, `src/main/Homepage.jsx`, removed `src/App.test.js` | Bug fixes from October (Phase 0 in the [engineering plan](engineering-plan.md)), mixed with the owner's own edits |
| `src/utils/imageGallery.js`, `Gallery.jsx`, `ImageCard.jsx`, `ImagePickerModal.jsx` and its CSS, `MenuManager.jsx` | The owner's unfinished photo picker |
| `docs/` | All planning documents, including this one |
| `.claude/` | The pre-PR review and its gate |

`MenuManager.jsx` had `testerMode = true` in the working folder. That shows a button which can overwrite a shop's live menu. The owner agreed on 22 December 2026 to commit it as `false`. Keep it `false` in every commit.

## 3. Rules

1. **Never touch live systems.** Do not deploy, change rules or write data in `order-sys-ba469` or any other real project. Use the emulators with a project ID starting `demo-`, which cannot reach real services.
2. **Never merge to `main`.** Vercel may publish `main` to the live site by itself. Nobody has checked. Pull requests go into a branch called `pilot`, and the owner merges.
3. **Run the [pre-PR review](../../.claude/skills/pre-pr-review/SKILL.md) before every pull request.** It runs the checks, the [code review](../../.claude/skills/bitepilot-code-review/SKILL.md) and the [quality gate](../../.claude/skills/bitepilot-quality-gate/SKILL.md). Creating a pull request is blocked until all three are recorded for the exact commit and base branch. The quality gate also runs on GitHub for every pull request.
4. **Only the server writes.** If a screen seems to need a direct database write, the design of that step is wrong.
5. **No real people's details** in tests, sample data, screenshots or logs. Use the made-up shops from step 1.
6. **Do not open or copy `backend/.env` files.** `backend/` is old, ignored by Git and will be removed.
7. **Leave the old screens working** until the switch in step 8. New screens sit beside them.
8. **No claims of legal compliance.** Legal pages keep their draft banner until a lawyer approves them.
9. **Ask the owner before** anything that costs money, creates an account, goes public or deletes something you did not create.

**How the owner likes to work:** complete proposals with sensible defaults chosen, not a string of small questions. Plain words. Say clearly what was not tested.

## 4. Before step 1

1. Show the owner the uncommitted files and agree what goes in. Then create the branch `pilot` from `main`, and a branch `pilot-baseline` from that.
2. Commit in three parts: bug fixes, photo picker, then documents with `.claude/`.
3. Run the tests and the build, run the pre-PR review, and open the pull request into `pilot`.

Do not add `build/`, `backend/`, `.env` files or `node_modules/`.

## 5. Tasks

One pull request per numbered line, in order. Each ends with passing tests. The section numbers are in the pilot architecture.

### Step 1. Foundations

| # | Task | Done when |
|---|---|---|
| 1.1 | Add `firebase.json`, `firestore.rules` and `storage.rules` (refuse everything), `firestore.indexes.json`, `functions/` on Node 22, and one command that starts the emulators and the app | A new checkout starts with one command and no Google sign-in |
| 1.2 | Bundle `src/domain` into the functions with esbuild | The same price test passes in the app and in a function |
| 1.3 | Rewrite `src/domain` to sections 4, 6 and 7a: steps one at a time, delivery steps, sizes, fees, areas, opening hours, item changes | Unit tests cover every allowed and refused step, midnight closing times and Johannesburg dates. Old screens still work through `toLegacyRows` |
| 1.4 | Add sample data: two made-up shops, all four staff roles, orders in every state | A reset command gives the same data every time |
| 1.5 | Add automatic checks on pull requests, and a `scripts/deploy.sh` that is **not run** | The same checks run locally with one command. The GitHub account has run out of free minutes before, so local checks are what count |

### Step 2. The order engine

| # | Task | Done when |
|---|---|---|
| 2.1 | `POST /orders` (section 7) | 20 orders at once get 20 different numbers. A repeated key gives the same order. A wrong total gives `MENU_CHANGED`. A closed shop refuses |
| 2.2 | `move`, `undo`, `pay`, `cancel`, `note` (sections 5 and 6) | Two staff moving one order at once: one wins, the other gets `ORDER_MOVED` |
| 2.3 | `change`, for swapping or leaving out one item (section 7a) | A swap never raises `dueCents`. The original items and `totalCents` never change |
| 2.4 | Reading rules (section 8) | Tests cover each role, another shop's member, a removed member and a stranger, on **every** collection. `tracking` cannot be listed. `orders` holds no `trackId` |
| 2.5 | Limits on fake orders | Limits work, and many people sharing one network address can still order |

### Step 3. Customer screens

| # | Task | Done when |
|---|---|---|
| 3.1 | Shared parts: colours, type, buttons, fields, headers, from the look in the [screens list](../05-design/screens.md) | Contrast and touch sizes pass, and the keyboard reaches everything |
| 3.2 | Shops, menu, item, allergies | Sold-out items and a closed shop show as designed |
| 3.3 | Your order (with "If it runs out"), your details, sending | A lost connection never shows a false success and never makes a second order |
| 3.4 | Order page, cancelled, not found, receipt, "Something was wrong" | Refreshing keeps everything. The page holds no name, phone or address from the server |

### Step 4. Staff and the order board

| # | Task | Done when |
|---|---|---|
| 4.1 | Sign-in with Google or an email link, invitations, roles including Driver | A removed person loses access at once, even with the page open |
| 4.2 | Order board, on tablet and phone | Two boards stay in step. Offline is obvious, and buttons stop |
| 4.3 | One order: payment, cancel with a reason, "Ran out", check before Ready, replies to problems | Matches sections 6 and 7a |
| 4.4 | Minute signal, sound, "Sound off" warning | Orders pause 5 minutes after the last board goes quiet, and resume when it returns, unless a person stopped them |

### Step 5. Owner

| # | Task | Done when |
|---|---|---|
| 5.1 | Setup, shop agreement, test order | A new shop opens without help. The test order never counts as a sale |
| 5.2 | Menu, items, sizes, allergens, photos | Two people saving at once never lose work silently. Photos are shrunk first |
| 5.3 | Today and Orders, with export | Totals match a set worked out by hand, including cancelled, unpaid and changed orders |
| 5.4 | QR codes with counts, made in the app | Nothing is sent to `api.qrserver.com`. Old `/store/{id}` and `/menu/{id}` addresses reach the right shop |

### Steps 6 to 8. Wait for the owner

Follow section 13 of the architecture. Step 6 needs the new Firebase project and real phones. Step 7 needs a decision on delivery. Step 8 needs a lawyer, company details and a domain.

## 6. Questions only the owner can answer

| Question | Needed for | Assume until then |
|---|---|---|
| Are Mornee Grills and Sweet n Lovely taking real orders today? | Step 8 | Yes |
| New Firebase project in Johannesburg, with a billing card | Step 6 | Emulators only |
| Does the first pilot shop deliver? | Step 7 | Collect only |
| Which domain? | New printed QR codes | `web.app` for testing |
| Company name, registration, address, Information Officer, support contacts, plan name and price | Step 8 | `[brackets]` |

**Urgent, and separate from the build:** the owner should check the access rules on `order-sys-ba469`. If anyone can read them, customers' names and phone numbers are exposed now.

## 7. Gaps you will meet

- The four features in section 7a have written rules but **no designs**. Build them in the style of the nearest screen and show the owner a picture before the pull request.
- The Team design has no Driver role.
- "My details" promises a code by SMS. The pilot has no SMS. Use the wording in section 12.
- Nobody has proved that scheduled functions work in `africa-south1`, or how fast the first request is there.

## 8. Code worth copying

From the owner's own project at `C:\Users\amahl\Downloads\applications\smart-shop` (read only, never change it):

| Need | File |
|---|---|
| Emulator settings | `firebase.json` |
| Shop paused check | `functions/ordering.js` and its test |
| Building an order on the server | `functions/commerce.js` and its test |
| Keeping order details unchanged | `firestore.rules`, `preservesOrderSnapshot` |
| Deploy script with checks | `scripts/deploy.sh` |

The engineering plan also points to a `stem-hub` project for rules tests. It was not at that path on 22 December.

## 9. Ending a session

Update the table below in the same pull request, so the next session knows where to start.

Step 1's pull requests are stacked: each targets the branch of the one before, so it shows only its own change. Merge them in order, #1 first; each moves onto `pilot` when the branch below it is merged and deleted. Step 2 starts from `pilot-1-6-quality`, or from `pilot` once all are merged. `npm run check` and `npm run quality -- --base <branch>` are the checks that count.

| Task | Status | Pull request | Not tested, or left over |
|---|---|---|---|
| Section 4, baseline | Done. Pull request open | #1, `pilot-baseline` into `pilot` | Three commits as agreed with the owner, plus this table. Tests (13) and build pass. Nothing run in a browser. The photo picker is not wired to any screen. `pilot` is a copy of `main` at `187b498` |
| 1.1 Emulators and one command | Done. Pull request open | #2, `pilot-1-1-emulators` | `npm run dev` worked from a fresh clone with the Firebase sign-in hidden. On the very first run, after installing, the function took 97 seconds to start and the first request failed; the second run answered in 8 seconds. Twice this computer stalled Node for a long time (once 17 minutes before the Firebase CLI began, once a build and an install that never finished), probably the disk or virus scanner; nothing in the project explains it. Firestore and Storage refuse a stranger (checked by hand here, automated in 1.5). Scheduled functions in `africa-south1` are still unproven: only a deploy can show that. This computer has Google default credentials from another tool; with a `demo-` project they cannot reach anything real. `npm start` now uses the emulators: set `REACT_APP_FIREBASE_TARGET=live` to reach the live project on purpose |
| 1.2 Shared rules bundled into functions | Done. Pull request open | #3, `pilot-1-2-bundle` | `functions/build.mjs` bundles `functions/src` and `src/domain` into `functions/lib/index.js` (esbuild). The seven cases in `src/domain/price-cases.json` pass in the app (Jest) and against the bundle (node:test). The emulator loads only `api` from the bundle. Not tested: the watch rebuild during `npm run dev` reloading a running emulator; a real deploy of the bundle |
| 1.3 Shared order rules rewritten | Done. Pull request open | #4, `pilot-1-3-domain` | New modules in `src/domain` (steps, hours, areas, menu, changes, due, placing, time, errors), exported from `index.js`. 185 app tests: every step pair for collect and delivery, midnight closing times, Johannesburg dates (also run with the computer on UTC and on Kiritimati time), sizes, fees, areas, item changes. The 8 shared quote cases also pass against the function bundle. Old screens read pilot orders through `toLegacyRows`, tested in unit tests only: no old screen was opened. Choices made where the documents are silent: "three or more items" counts quantity; a payment record is taken to cover `totalCents` when working out money owed back, and `refund` keeps `repaidCents` so nothing is paid back twice; with split hours, an area whose last time is before an opening starts takes no deliveries in that opening; hours or last times that cannot be read count as closed; cancelling needs a reason; a swapped unit cannot be changed again |
| 1.4 Sample data | Done. Pull request open | #5, `pilot-1-4-sample-data` | `npm run reset` (and every `npm run dev`) loads two made-up shops, all four roles in each plus a removed member, 14 orders in every step, with contact, delivery, tracking and key records laid out as in section 4. Resets in the same and in separate emulator sessions, and the one inside `npm run dev`, gave the same fingerprint (79 documents, 9 accounts). The reset checks the port really is an emulator before deleting, and hides this computer's Google credentials from itself. Refuses a non-`demo-` project, a host off this computer, and stopped emulators. Fixed dates (22 December 2026), so the orders are not "today" on later days, and from 20 January 2027 their 30-day records are past their removal date; screens that hide expired records will hide them. Orders have no `checkAt` yet (the sweep, step 6). Staff accounts have no passwords: how they sign in comes in task 4.1. The document layout follows section 4, but nothing reads it yet, so it may need adjusting in step 2 |
| 1.5 Checks and deploy script | Done. Pull request open | #6, `pilot-1-5-checks` | `npm run check` runs app tests, function tests, the build and the rules tests in the emulators, and lists every result; all passed here in about 90 seconds. Rules tests try 8 kinds of person against 20 paths covering every collection in section 4; loosening the rules makes them fail. `.github/workflows/checks.yml` runs `npm run check` on pull requests; whether GitHub runs it depends on the account's free minutes. `scripts/deploy.sh` is written and **not run**: only its early refusals were tried (no project, a malformed ID, a `.firebaserc` nickname, the old project, a demo project, uncommitted changes). It will refuse any build that still points at `order-sys-ba469`, which today's build does, until step 6. `npm run deploy` now runs it instead of the old GitHub Pages command |
| Code review and quality gate | Done. Pull request open | #7, `pilot-1-6-quality` | Added at the owner's request after step 1. Two skills: `bitepilot-code-review` (bugs, holes, the BitePilot rules) and `bitepilot-quality-gate` (`npm run quality`, SonarQube's default gate on new code, using SonarSource's own JavaScript rules from `eslint-plugin-sonarjs`, LGPL, a development tool only). The PR gate now needs both, plus the pre-PR review, for the exact commit and base, and refuses a pull request with no base or into `main`. The quality gate also runs on GitHub for every pull request. All six step 1 pull requests were reviewed with both. What each review fixed is in a `Fix review findings` commit on that pull request's branch, merged up the stack; what was left open is in the session report. Not a real SonarQube server: SonarCloud would need an account, and its rule types are copied by hand in `scripts/quality.mjs` |
