# Conventions

How code is written here, taken from the code itself. New code follows the **pilot** column. The **old app** column describes what you will meet, not what to copy.

## Files and names

| | Old app | Pilot |
|---|---|---|
| Screens | `src/views/*.jsx`, owner tools in `src/views/businessManager/`, PascalCase (`CheckoutPage.jsx`) | New screens sit beside the old ones until step 8 (handover, rule 7); design in [05-design/screens.md](05-design/screens.md) |
| Styles | One CSS file per screen in a `styles/` folder beside it (`views/styles/CheckoutPage.css`) | Shared parts come in task 3.1 |
| Data access | `src/services/`, PascalCase classes with static methods (`OrderService.createOrder`) or objects (`StoreController`) | Server routes in `functions/src/`; the browser only reads |
| Business rules | Spread through screens and services | `src/domain/*.js`, camelCase file names, named exports, no default exports |
| Tests | — | Beside the code: `src/domain/menu.test.js` (Jest). Server: `functions/test/*.test.js` (`node:test`). Rules and tools: `tests/rules/`, `tests/tools/` (`node:test`, `.mjs`) |
| Scripts | — | `scripts/*.mjs` (ES modules), started through `npm run` |

Branches: `pilot-<step>-<task>-<name>` (`pilot-1-3-domain`). Commits: a short imperative summary, then what changed and why. Review fixes are committed as "Fix review findings for task X.Y: ...".

## Order rules (`src/domain`)

- **Pure functions only:** no React, Firebase, `Date.now()` or browser APIs. Pass the time in (`nowMs`, `at`), so tests are exact.
- **Money is whole cents** (`unitCents`, `totalCents`, `dueCents`). Convert at the edges with `toCents` and `formatRand` ([orders.js](../src/domain/orders.js)). Never add floats.
- **Days and clock times are Africa/Johannesburg**, through [time.js](../src/domain/time.js), and never the computer's time zone. Tests also pass with the computer on UTC or on Kiritimati time.
- **Return a new object; never change the one passed in.** Placed `lines` and `totalCents` never change. Corrections go in `changes` or `history`, and `dueCents` is worked out again.
- **Refuse with `fail(code, message, details)`** ([errors.js](../src/domain/errors.js)). Codes are UPPER_SNAKE (`MENU_CHANGED`, `ORDER_MOVED`). Messages are plain sentences a customer or staff member can read. `details` carries data for screens, never personal details.
- **Check input types exactly:** `Number.isInteger` for quantities and indexes. A string `"0"` is not a number here.

## Server (`functions/`)

- Node 22, `firebase-functions` v2, region `africa-south1`, set once in [functions/src/index.js](../functions/src/index.js).
- Every error response uses the shared form: `sendError(res, status, code, message, details)` ([api.js](../functions/src/api.js)).
- Every new route checks the person's role in that shop, uses a transaction where changes belong together, and is safe to repeat with the same key ([pilot architecture, section 5](03-architecture/pilot-architecture.md)).
- Never put a trigger in `src/domain`. Firebase loads every trigger exported from the bundle.

## Screens

- Plain wording, no emoji, and no false success after a failed or lost request.
- Show the customer only messages written for them ([customerMessage](../src/domain/orders.js)). Database and network errors go to the console, and the customer sees a general message.
- Accessibility: at least 360 px wide, keyboard reachable, contrast at least 4.5 to 1, touch targets at least 44 px.
- `react-hooks/exhaustive-deps` warnings exist in old screens. New code has none.

## Dependencies

- App packages go in the root `package.json`, server packages in `functions/package.json`. Tools only (esbuild, firebase-tools, eslint-plugin-sonarjs) go in `devDependencies`.
- Add a package only when it is needed, maintained, not a duplicate and licensed for its use. Say why in the pull request. Commit the lock file.
- Install with `npm ci` (`npm run dev` does this when a package is missing).

## Avoid

- Reading or writing `order-sys-ba469` from tests, scripts or local runs.
- Copying `AdminAuthWrapper`'s MD5 check, or trusting anything in `sessionStorage` or `localStorage`, for access.
- Working out prices, totals or order numbers in the browser for anything the server will store.
- Reading whole collections and filtering in the browser.
- Real names, phone numbers or addresses anywhere in the repo, test data included.
- Loosening a rule, test or quality threshold to get a pass.
- `console.log` of orders, contacts or tokens.
- Big rewrites of old screens: they are replaced in step 8, not refactored now.
