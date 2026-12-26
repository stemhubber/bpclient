# Architecture

How BitePilot is built **today**, from the code on the `pilot` branch stack (checked 22 December 2026). The planned design is in [03-architecture/pilot-architecture.md](03-architecture/pilot-architecture.md); this file says how much of it exists.

Labels: **Fact** (seen in the code or a command), **Unknown** (needs access to a live system, or the owner).

## 1. Two systems in one repo

| | Old app | Pilot (in progress) |
|---|---|---|
| What | React screens for customers, kitchens and owners | A server-checked rebuild: shared order rules, server functions, refuse-all rules |
| Data | Live Firebase project `order-sys-ba469` | Local emulators, project `demo-bitepilot`. A new Johannesburg project comes in step 6 |
| Writes | From the browser, straight to Firestore | Only the server writes (rule 4). Browser writes are refused |
| Published by | Vercel, from `main` (Fact: GitHub deployment records) | Not deployed. [scripts/deploy.sh](../scripts/deploy.sh) is written but has never run |
| Ends | Step 8 switch | — |

Both use the same React app. [src/services/firebase.js](../src/services/firebase.js) chooses the project: production builds, or `REACT_APP_FIREBASE_TARGET=live`, use `order-sys-ba469`; everything else (`npm start`, `npm run dev`, tests) uses `demo-bitepilot` and the emulators on `127.0.0.1`. Tested in [src/services/firebase.test.js](../src/services/firebase.test.js).

The old screens show nothing on the emulators, because the emulator rules refuse all reads until task 2.4 adds reading rules.

## 2. Frontend (old app)

- **Toolchain:** Create React App (`react-scripts` 5), React 19, `react-router-dom` 7. Entry: [src/index.js](../src/index.js), then [src/App.js](../src/App.js), then [src/main/Homepage.jsx](../src/main/Homepage.jsx), which holds the routes and most app state (cart, user, store, orders).
- **Routes** ([src/main/Homepage.jsx](../src/main/Homepage.jsx)): `/`, `/list`, `/store/:id`, `/menu/:id`, `/checkout/:id`, `/print` (receipt), `/orders/:id`, `/admin/:id` (kitchen board), `/manage/:id` (owner tools), `/stats`, `/login`, `/about`, `/register-store`. The printed QR codes point at `/store/{id}` and `/menu/{id}`, so those must keep working.
- **Folders:**
  - `src/views/` holds screens, with owner tools in `src/views/businessManager/` and CSS beside them in `styles/` folders.
  - `src/services/` holds data access, as static classes or objects (`OrderService`, `ProductsService`, `UserController`, `StoreController`, ...).
  - `src/models/`, `src/utils/` and `src/hooks/` hold small helpers.
- **Stores** are hard-coded in [src/services/StoreController.js](../src/services/StoreController.js), not in the database. They include real businesses' names and contacts; do not copy them into tests.
- **Libraries in use:**
  - `framer-motion` for animation;
  - `tesseract.js` for reading a menu photo ([src/views/MenuOCRProductForm.jsx](../src/views/MenuOCRProductForm.jsx));
  - `crypto-js`, for MD5 in the admin check.

  `twilio`, `@vonage/server-sdk` and `react-chartjs-2` are in `package.json`, but nothing in `src` imports them (Fact, 22 December 2026).

## 3. Shared order rules: `src/domain`

Pure functions with no Firebase and no React, used by both the app and the server ([pilot architecture, section 10](03-architecture/pilot-architecture.md)).

| File | Holds |
|---|---|
| [orders.js](../src/domain/orders.js) | The old checkout's rules (`buildOrder`, money helpers `toCents`/`formatRand`, `customerMessage`, `checkoutPayload`) and `toLegacyRows`, which lets old screens show pilot orders |
| [steps.js](../src/domain/steps.js) | Order steps (new, preparing, ready, collected; or on_the_way, delivered; cancelled), `move`, "cannot deliver", the check before Ready |
| [menu.js](../src/domain/menu.js) | Prices from the shop's own menu, sizes, `MENU_CHANGED`, limits (20 of each item, 30 lines) |
| [areas.js](../src/domain/areas.js), [hours.js](../src/domain/hours.js), [time.js](../src/domain/time.js) | Delivery areas and fees, opening hours across midnight, Africa/Johannesburg dates |
| [changes.js](../src/domain/changes.js), [due.js](../src/domain/due.js) | "If something runs out": leave out or swap, `dueCents`, money owed back |
| [placing.js](../src/domain/placing.js), [errors.js](../src/domain/errors.js) | A new order from a quote; `DomainError` with `{ code, message, details }` |

Money is whole cents. Placed lines and `totalCents` never change; `dueCents` is worked out from `changes`.

## 4. Backend

- **Pilot functions** ([functions/](../functions/)): Node 22, `firebase-functions` 7 (v2 `onRequest`), `firebase-admin` 14, region `africa-south1`. [functions/build.mjs](../functions/build.mjs) bundles `functions/src` and `src/domain` with esbuild into `functions/lib/index.js` (ignored by Git), so both sides run the same rules. One function, `api` ([functions/src/api.js](../functions/src/api.js)), answers `GET /health` with `{ ok: true }` and gives everything else a 404 in the error form. The order routes come in step 2 ([pilot architecture, section 5](03-architecture/pilot-architecture.md)).
- **Old app's server:** the phone code (OTP) for sign-in and for "forgot access code" is sent by an outside server at `https://mapss-s29y.onrender.com` ([src/services/UserController.js](../src/services/UserController.js)). Its code is probably in the ignored local `backend/` folder. **Unknown:** what is deployed there, who owns it, and what it costs.

## 5. Data

**Old app** (Firestore in `order-sys-ba469`, written from the browser):

| Collection | Used by |
|---|---|
| `orders` | One document per order: the aggregate form since the baseline; older data has one document per item. [src/services/OrderService.js](../src/services/OrderService.js) |
| `store_products` | Menu items. [src/services/ProductsService.js](../src/services/ProductsService.js) |
| `users` | Customer profiles, keyed by phone number. [src/services/UserController.js](../src/services/UserController.js) |
| `reviews`, `alerts`, `visits` | Reviews, owner notices, visit counts |

Photos go to Firebase Storage ([src/services/MediaController.js](../src/services/MediaController.js), [GalleryController.js](../src/services/GalleryController.js)).

**Unknown:** the live project's security rules. They are not in the repo, and nobody has checked them. If they allow open reads, customers' names and phone numbers are exposed. This is the most urgent open item ([KNOWN-ISSUES.md](KNOWN-ISSUES.md)).

**Pilot** (designed in [pilot architecture, section 4](03-architecture/pilot-architecture.md), laid out in the sample data, and not yet read by any code):

- shops with `members` and `private/settings`;
- orders without personal details;
- `contacts` and `deliveries`, removed after 30 days;
- `tracking`, `orderKeys`.

[firestore.rules](../firestore.rules) and [storage.rules](../storage.rules) refuse everything. Reading rules come in task 2.4.

## 6. Sign-in and permissions

- **Customers (old app):** a phone code from the Render server, then a profile in `users`, kept in `sessionStorage`. No Firebase Auth sign-in.
- **Owners and kitchens (old app):** [src/auth/AdminAuthWrapper.jsx](../src/auth/AdminAuthWrapper.jsx) compares an MD5 of a typed code in the browser, remembers it in `sessionStorage`, and lets everyone in when a store has no code. **This is not security:** anyone can open the admin screens by editing browser storage.
- **Pilot:** designed, not built. Roles of owner, manager, kitchen and driver, as member records per shop, checked on the server; sign-in with Google or an email link (task 4.1). The sample data has staff accounts without passwords.

## 7. Hosting and delivery

| What | How | Evidence |
|---|---|---|
| Live old app | Vercel builds `main` | GitHub deployment records. No `vercel.json`; build settings **unknown** |
| Demo pages | GitHub Pages publishes `docs/demo/` on pushes to `main` | [.github/workflows/deploy-bitepilot-demo.yml](../.github/workflows/deploy-bitepilot-demo.yml) |
| Checks | `npm run check` on pull requests and pushes to `pilot`; `quality` job on pull requests | [.github/workflows/checks.yml](../.github/workflows/checks.yml). GitHub's free minutes have run out before; then local runs count |
| Pilot release | `npm run deploy -- --project <id>`: preview channel by default, `--live` for functions, then rules, then site | [scripts/deploy.sh](../scripts/deploy.sh), **not run**. Refuses `order-sys-ba469` |

## 8. Tooling for changes

- `npm run dev` ([scripts/dev.mjs](../scripts/dev.mjs)): installs what is missing, builds and watches the functions, starts the auth, Firestore, functions and storage emulators, loads the sample data, and starts the app.
- `npm run reset`: reloads the sample data into running emulators. It refuses anything that is not a local `demo-` emulator.
- The PR gate, the code review and the quality gate are in [.claude/](../.claude/), [scripts/quality.mjs](../scripts/quality.mjs) and [quality.config.json](../quality.config.json). See [TESTING.md](TESTING.md).

## 9. Critical dependencies

- **Firebase:** project `order-sys-ba469` for the old app, emulators for the pilot.
- **Vercel:** hosting for `main`.
- **The Render OTP server:** sign-in.
- **GitHub:** code, pull requests and Actions.
- **External services the old app calls:**
  - `api.qrserver.com`, for QR images in [PrintModal.jsx](../src/views/businessManager/PrintModal.jsx), to be replaced in task 5.4;
  - Google Maps embeds;
  - images on Firebase Storage in another project (`droppot`).

## 10. Planning documents

The October planning set ([docs/README.md](README.md)) audits the old app and proposes the rebuild. Where it differs from this file about the current code, this file wins. Where it differs from the handover or the pilot architecture about the plan, those win.
