# Engineering plan: harden BitePilot in place

> **Read first, 22 December 2026.** Phase 0 below is done in the working tree. For Phases 1 to 5, follow [handover.md](handover.md) instead. The verified gaps in section 2 are still accurate.

**Prepared:** 27 October 2026. **Status:** Phase 0 implemented in the working tree (uncommitted); Phases 1–5 proposed.

This plan turns the discovery docs in this folder into work that can be shipped. It agrees with their audit. It changes the delivery approach in one important way, explained below.

## 1. How this plan differs from the discovery docs

The discovery docs ([review checkpoint](../00-review-checkpoint.md), [roadmap](implementation-roadmap.md)) found the right problems. Spot-checks against the source confirmed every critical and high finding. They do, however, propose a **rebuild**: a new repo (BP-004), 10–19 engineer-weeks, and interviews, legal review and account inventory before any code. For a solo developer with two merchants' data in production, that path is too slow and leaves known bugs live in the meantime.

**Recommendation: incremental hardening in this repo, porting patterns already proven in your other two products.**

| Problem in BitePilot | Already solved in | Reuse |
|---|---|---|
| One doc per cart item, client totals | `smart-shop/functions/commerce.js` (`buildOrder`, `normalizeSelection`, `offerSnapshot`) | Single order aggregate, `items[]` with price snapshot, `pricingSnapshot`, `schemaVersion: 2` |
| Anyone can write orders/prices | `smart-shop/functions/index.js` `/public/businesses/:slug/checkout-sessions` | Public order creation through Admin SDK in a function; client never sets price |
| Store closed state not enforced | `smart-shop/functions/ordering.js` `assertAcceptingOrders` + test | Copy almost verbatim |
| MD5 code / sessionStorage "auth" | `smart-shop/firestore.rules` `ownsBusiness`, `businesses/{id}/members` | Firebase Auth + membership docs + rules |
| Arbitrary status jumps, edited totals | `smart-shop/firestore.rules` `validOrderStatusTransition`, `preservesOrderSnapshot` | Rules-level transition and immutability guard |
| Customer order tracking without login | `smart-shop` `clientTokenHash` + `/public/.../orders/:publicReference` | Hashed tracker token for guest orders |
| No rules tests | `stem-hub/functions/services/firestoreRules.test.js` | `@firebase/rules-unit-testing` against emulator |
| No CI, unsafe deploys | `stem-hub/.github/workflows/ci.yml`, both repos' `scripts/deploy.sh` | Build+test on PR; deploy script with test gate and bundle check |
| OTP abuse / SMS cost | `stem-hub/functions/middleware/rateLimiter.js`; `smart-shop/functions/providers/messaging` | Rate limit + provider registry, if SMS stays |

Also keep from the discovery docs: modular monolith on Firebase (ADR-002), deterministic summaries (ADR-003), receipts from persisted snapshots (ADR-004), BitePilot stays separate from Webilo (ADR-001).

One deliberate deviation from smart-shop: **keep `orders` as a top-level collection** with a canonical string `storeId`, instead of moving to `stores/{id}/orders`. Rules can check membership via `resource.data.storeId`, and this avoids a collection move for live data.

## 2. Verified gaps (source-checked 27 Oct 2026)

Severity reflects production exposure. "New" marks issues not in the discovery docs.

| # | Severity | Gap | Evidence | Ticket |
|---|---|---|---|---|
| G1 | Critical | Owner gate is client-only; MD5 of the access code ships in the bundle, so it can be brute-forced offline; stores without `code` are open | [AdminAuthWrapper.jsx](../../src/auth/AdminAuthWrapper.jsx), [StoreController.js](../../src/services/StoreController.js) | BP-120 |
| G2 | Critical | Every visitor downloaded **all** stores' orders (names, phone numbers) | [Homepage.jsx](../../src/main/Homepage.jsx) listener | BP-103 ✅ (partial), BP-122 |
| G3 | Critical | No auth identity: users are looked up by phone number from an unauthenticated OTP host; rules unknown/likely open | [UserController.js](../../src/services/UserController.js), [AuthPages.jsx](../../src/auth/AuthPages.jsx) | BP-120, BP-121, BP-122 |
| G4 | High · **New** | Uncommitted change made checkout **always report failure**: `finally { return false }` overrides the success return | `Homepage.handleConfirmAndPay` (pre-fix) | BP-101 ✅ |
| G5 | High · **New** | Checkout crashes for logged-out users (`user.uid`); `store` prop never passed (`storeId=` vs `store`) | [CheckoutPage.jsx](../../src/views/CheckoutPage.jsx) | BP-101 ✅ |
| G6 | High | One Firestore doc per cart item, written sequentially, errors swallowed → partial orders shown as success | `OrderService.createOrders` (pre-fix) | BP-102 ✅ |
| G7 | High · **New** | Status change updated only the **first** item doc of a multi-item order; other items stayed "Pending" | `Homepage.handleStatusChange` (pre-fix) | BP-104 ✅ |
| G8 | High | Prices and totals come from the browser; `parseInt` dropped cents | Checkout / `calculateTotal` | BP-102 ✅ (cents), BP-130 (trust) |
| G9 | High | Order number = client-side count + 1 → duplicates under concurrency | `OrderService` | BP-130 |
| G10 | High | Receipt shows render time, crashes with no user, lost on refresh | [ReceiptView.jsx](../../src/views/ReceiptView.jsx) | BP-105 ✅ (time/crash), BP-140 |
| G11 | High · **New** | Profile "Save" only calls `alert()`; store registration, open/closed toggle and profile live in memory only (`StoreController` dummy array) | [BusinessProfileManager.jsx](../../src/views/businessManager/BusinessProfileManager.jsx), [StoreStatusController.jsx](../../src/views/StoreStatusController.jsx) | BP-113 |
| G12 | High · **New** | `testerMode = true` (uncommitted) exposes "SaveAll" which overwrites the store's Firestore menu with hardcoded data on double-click | [MenuManager.jsx](../../src/views/businessManager/MenuManager.jsx) | BP-107 (owner) |
| G13 | High | Stats: `getStats` reads whole `visits`/`orders` collections; item rows counted as orders; revenue ignores cancellations | [StatsController.js](../../src/services/StatsController.js) | BP-150 |
| G14 | High | Backend (OTP, Twilio) untracked under ignored `backend/` with local `.env`; two duplicate servers; `Math.random` OTP in a memory Map | `backend/api/` | BP-110, BP-123 |
| G15 | Medium · **New** | Manager/stock views get hardcoded store-1 products (`new ProductController(1)`) regardless of store | `Homepage.jsx` | BP-113 |
| G16 | Medium | `npm test` failed (empty suite); no CI for app code | `src/App.test.js` (removed) | BP-106 ✅, BP-112 |
| G17 | Low | Server SDKs (`twilio`, `@vonage/server-sdk`) in frontend `package.json`, unused | `package.json` | BP-108 |

## 3. Tickets

Sizes: XS < 1 day, S 1–3 days, M 3–7 days, L 1–2 weeks (solo, part-time will stretch these). Each ticket should be one PR.

### Phase 0: Stabilize (no infrastructure changes) — implemented in this pass

| ID | Ticket | Acceptance | Size | Status |
|---|---|---|---|---|
| BP-101 | Fix checkout regression and crashes | Successful save navigates to receipt; failed save shows an error; logged-out user sees a prompt, no crash; the `store` prop reaches the checkout page | XS | ✅ Done |
| BP-102 | One order document per checkout | `createOrder` writes a single `schemaVersion: 2` doc with `items[]`, integer cents, `currency`, `payment {method,status:'unpaid'}`; throws on failure; doc id pre-allocated per checkout visit so a retry overwrites rather than duplicates | S | ✅ Done |
| BP-103 | Scope live orders to the active store | Listener queries `where('storeId','in',[string, number])`; no subscription without a store; "new order" sound only on genuinely new orders | XS | ✅ Done |
| BP-104 | Status transitions + history | Kitchen dropdown offers only forward moves or Cancel; Completed/Cancelled locked; all docs of an order update in one batch; `statusHistory` appended | S | ✅ Done |
| BP-105 | Receipt correctness | Receipt date = order time; total from cents; no crash without user | XS | ✅ Done |
| BP-106 | Test baseline | Pure domain module [src/domain/orders.js](../../src/domain/orders.js) with 13 tests; `npm test -- --watchAll=false` passes | XS | ✅ Done |
| BP-107 | Disable menu SaveAll before next deploy | Set `testerMode = false` (or gate behind an emulator flag) | XS | ⚠️ Owner decision (left as you set it) |
| BP-108 | Remove unused server SDKs from frontend | Drop `twilio`, `@vonage/server-sdk`, `crypto-js` (after BP-120) from root `package.json`; build passes | XS | Proposed |

**Compatibility design:** existing views (kitchen, tracker, stats, stock, receipt) expect one row per item with a `product` field. `toLegacyRows()` expands v2 orders into that shape at read time, and legacy docs pass through unchanged. Old and new orders therefore render side by side with no data migration, and each view can move to `order.items` in its own ticket.

**Known interim limits:** prices and order numbers are still client-computed (BP-130); any visitor to a store's menu can still read that store's orders until rules exist (BP-122); `StatsController.listenToStats` counts docs, so a new multi-item order counts as 1 where a legacy one counted per item.

### Phase 1: Foundation

| ID | Ticket | Acceptance | Size | Depends |
|---|---|---|---|---|
| BP-110 | Bring Firebase config into the repo | **First export the currently deployed rules** (`firebase firestore:rules:get` / console) and commit them unchanged as the baseline; add `firebase.json`, `.firebaserc`, `firestore.indexes.json`, `storage.rules`; move `backend/api/functions` → `functions/` **without** `.env`; delete `backend/api/server.js` duplicate; `.env.example` lists secret names only | S | — |
| BP-111 | Emulator workflow | `REACT_APP_USE_FIREBASE_EMULATORS=true` connects Auth/Firestore/Functions/Storage emulators (copy smart-shop `firebase.json` emulator block); seed script with two synthetic stores | S | BP-110 |
| BP-112 | CI + deploy script | PR workflow: `npm ci`, build, `npm test`, `cd functions && node --test` (from stem-hub `ci.yml`). Add `scripts/deploy.sh` with test gate and bundle API-key check (from smart-shop). Note: the account's Actions quota has run out before, so the script is the real gate | S | BP-110 |
| BP-113 | Stores and profile in Firestore | `stores/{storeId}` docs seeded from `StoreController` dummy data (ids kept as strings `"1"`, `"4"`); `StoreController` becomes an async repository with the same method names; profile Save, registration and open/closed toggle persist; menu/stock views use the store's real `store_products`, not `ProductController(1)` | M | BP-110 |

### Phase 2: Identity and access (critical security)

| ID | Ticket | Acceptance | Size | Depends |
|---|---|---|---|---|
| BP-120 | Owner/staff sign-in with Firebase Auth | Replace MD5 code + sessionStorage with Firebase Auth (phone auth via Firebase, or email/Google, see decision D2); `stores/{id}/members/{uid}` with `role: owner|manager|kitchen`; `AdminAuthWrapper` checks the member doc; existing owners get invited by phone/email | L | BP-113 |
| BP-121 | Customer identity | Customers sign in with Firebase Auth (phone or anonymous+name, see D3); orders carry `customerUid`; the tracker queries by `customerUid`, not phone; retire the Render OTP host from the client | M | BP-120 |
| BP-122 | Firestore + Storage rules v1 with tests | Deny by default. Public read: `stores`, `store_products`. Orders: member read/update by `storeId`, customer read own; status rule mirrors `canTransition`; snapshot fields immutable (port `preservesOrderSnapshot`). Rules tests (stem-hub pattern) cover anonymous, customer, other-store member and kitchen role. Kitchen/collection screens move behind member auth | M | BP-120, BP-121 |
| BP-123 | Retire legacy OTP backend | Remove `/send-otp`, `/verify-otp`, `/send-message` (an open SMS relay); rotate Twilio credentials, since they lived in untracked `.env` files and a public endpoint could send SMS on your account | S | BP-120 |

### Phase 3: Server-authoritative ordering

| ID | Ticket | Acceptance | Size | Depends |
|---|---|---|---|---|
| BP-130 | `placeOrder` function | HTTPS/callable function: loads prices from `store_products`, rejects unavailable or changed items (`409 MENU_CHANGED`), `assertAcceptingOrders`, assigns the order number from a per-store daily counter in a transaction, idempotency key = client `orderKey`. Move [src/domain/orders.js](../../src/domain/orders.js) logic into `functions/` (keep tests; port to `node:test`). Rules then deny client order creates | L | BP-122 |
| BP-131 | Kitchen transitions server-checked | Rules (or a function) enforce transitions and record actor uid in `statusHistory` | S | BP-130 |
| BP-132 | Customer status notifications | WhatsApp link stays; optional SMS behind a messaging provider adapter (smart-shop `providers/messaging`) with per-number rate limit | M | BP-130, decision D2 |

### Phase 4: Receipts and records

| ID | Ticket | Acceptance | Size | Depends |
|---|---|---|---|---|
| BP-140 | Durable receipt route | `/receipt/:orderId` reads the order doc (authorized customer or member); refresh and reprint show identical values; replaces route-state receipt | S | BP-121 |
| BP-141 | Legacy order migration | Dry-run script groups per-item docs by `id` into v2 orders, reports totals/counts per store, quarantines inconsistent ones; run on an export first; then remove `toLegacyRows` once views read `items` | M | BP-130 |
| BP-142 | Owner CSV export | Orders for a date range per store; totals reconcile with the summary | S | BP-122 |

### Phase 5: Insights you can trust

| ID | Ticket | Acceptance | Size | Depends |
|---|---|---|---|---|
| BP-150 | Correct stats definitions | Stats work on orders, not item rows; "orders", "items sold", "order value (excl. cancelled)" defined on screen; period + `Africa/Johannesburg` timezone shown; `getStats` scoped by store; golden-data tests | M | BP-141 |
| BP-151 | Visit tracking fix | One visit per session per store; no whole-collection reads | XS | BP-113 |

Defer (agreeing with discovery docs): online payments, ingredient stock deduction, promos, AI narratives, OCR auto-publish, multi-branch.

## 4. Decisions needed from you

These block Phase 2 onward. Phases 0–1 can proceed without them.

| ID | Question | Why it matters | Suggested default |
|---|---|---|---|
| D1 | Are Mornee Grills and Sweet n Lovely taking real orders today? | Decides how careful deploys and the migration must be | Assume yes: deploy rules only after BP-122 tests pass against an export |
| D2 | How should owners/staff sign in? | Firebase phone auth costs per SMS; email/Google is free | Google or email-link for owners; phone only if owners lack email |
| D3 | Must customers log in to order? | Login adds friction; guests need a tracker token instead | Guest checkout with name + phone and a hashed tracker token (smart-shop pattern) |
| D4 | Is `order-sys-ba469` on the Blaze plan? | Cloud Functions need Blaze | Enable Blaze with a budget alert before BP-130 |

## 5. Verification log

- `npx react-scripts test --watchAll=false`: **1 suite, 13 tests passed** (27 Oct 2026).
- `react-scripts build` to a scratch folder: **compiled with warnings**; none from changed files except a pre-existing hook-deps warning in `AdminView.jsx`.
- Not verified: behaviour against the live Firebase project (no browser session or production access in this pass). Before deploying, smoke-test on a dev server: place a multi-item order, see it in `/admin/:id`, move it Pending → Ready → Completed, and check the receipt date and total.
