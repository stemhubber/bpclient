# Current state audit

## Repository identification

**Observed:** BitePilot is `C:\Users\amahl\Downloads\applications\food-ordering-app`, a Create React App frontend at Git HEAD `baef8dc`, remote `https://github.com/stemhubber/bpclient.git`. Product identity is explicit in `public/index.html`, `src/main/WelcomePage.jsx`, and BitePilot logo files. It uses React 19.1, React Router 7, Firebase JS SDK 11.7, CRA 5.0.1, Chart.js wrapper, Framer Motion and OCR library. Runtime observed: Node 22.15.0, npm 10.9.2.

Webilo is `C:\Users\amahl\Downloads\applications\smart-shop`, package name `smart-shop`, with `webilo-mark.svg`, Webilo styles, Webilo product docs, commerce functions and payment integrations. It is a separate product and repository. No Webilo file was modified. `Downloads\BitePilotDemo` was empty. No other BitePilot candidate was found in the inspected app directory listing; an exhaustive machine-wide search was not performed.

## Worktree caution

At audit start, the worktree already contained modifications to `src/main/Homepage.jsx`, `src/services/OrderService.js`, `src/views/CheckoutPage.jsx`, `src/views/businessManager/MenuManager.jsx`, and untracked gallery/image-picker files. These remain user-owned and were not edited. `backend/` is ignored by the root `.gitignore` and does not appear in `git ls-files`; it contains backend candidates, local `.env` files, and a debug log. Treat those as local-only and resolve ownership/deployment before relying on them.

## Runtime and structure

- React SPA entry: `src/index.js` → `src/App.js` → `src/main/Homepage.jsx` routes.
- Services instantiate Firestore collections and expose reads/writes directly to browser UI. No separate tracked API server, root Firebase config, Firestore rules, Storage rules, CI workflow, migrations, or environment example was found.
- UI modules cover welcome/about, store list/site/registration, menu/cart/checkout, order tracking/admin, receipt, stats, business manager tabs (alerts, menu, profile, orders, stats, team, stock, help), reviews/replies, image gallery, notifications, motivation quotes, OCR form and offline indicator.
- Persistent concepts are evident in collection names `orders`, `users`, `store_products`, `visits`, `reviews`, `alerts`, and Storage uploads. Some stores/products are also hardcoded in `StoreController`/`ProductsController`; there is no authoritative schema or migration system.
- No AI provider integration or payment gateway implementation was found in the tracked BitePilot source. Checkout calls payment method `instore`; SMS/OTP is the only evidenced external business integration. Vonage is a dependency but no use was found. Image assets and QR/animation links have third-party dependencies.

## Feature confidence

| Capability | Source evidence | Status from audit |
|---|---|---|
| Menu and public ordering | `StoreOrderingUI`, `ProductListView`, `CartView`, `CheckoutPage`, `OrderService` | Implemented in source, not end-to-end verified; price/order persistence weaknesses |
| Kitchen/order handling | `AdminView`, `StoreStatusController`, status sound assets | UI and direct Firestore status writes implemented; transition integrity not enforced |
| Receipt | `ReceiptView`, `ReceiptView.css`, `PrintModal` | UI/print flow implemented; stable retrieval, accurate timestamp and printer recovery unverified |
| Owner summaries | `StatsController`, `StatsDashboard`, `AdvStatsDashboard` | Deterministic text and charts implemented; calculations have scope/typing problems; not reliable for decisions yet |
| Menu management | `MenuManager`, `MenuItemModal`, `ProductsService` | Implemented; some state and persistence inconsistencies, including current uncommitted edits |
| Stock | `StockManager`, `StockManagerController` | Partly inferred from menu/order data; ingredient extraction appears heuristic; validate before reuse |
| SMS verification | `UserController`, ignored backend candidates | Implemented in source; deployment, credential, OTP correctness and security unverified |
| Payment gateway | Checkout payload says `instore` | No gateway integration evidenced |
| AI insights/OCR | OCR component and dependency; no AI provider | OCR UI exists; operational accuracy and current use unverified; no AI narrative generation evidenced |
| Offline support | `useOfflineStatus`, `OfflineIndicator` | Connectivity banner only; offline order queue/sync not evidenced |
| Multi-tenant safety | `storeId` fields and store routes | Product intends multiple stores; authorization/isolation not evidenced as safe |

## Reproducibility and operational baseline

- `npm.cmd test -- --watchAll=false --runInBand --verbose` failed because `src/App.test.js` contains no tests (`Your test suite must contain at least one test`). No order, auth, receipt, tenant or analytics tests were located.
- `npm.cmd run build` compiled successfully to a separate temporary directory. ESLint warnings included loose equality, unused variables, missing React effect dependencies and an anonymous default export; Browserslist data was reported 18 months old. This build reflects the current worktree, including pre-existing owner edits. The existing ignored `build/` output was not overwritten.
- `npm` PowerShell script was blocked by local execution policy. `node` and `npm.cmd` are callable.
- No system date/source map from the app itself, browser screenshots, deployed build fingerprint, Firebase rules, backend deployment, or account state were verified.

## Significant evidence-based issues

| ID | Severity | Evidence and failure mode | Target disposition |
|---|---|---|---|
| BP-SEC-01 | Critical | `AdminAuthWrapper.jsx` compares a client-entered code to client-side MD5 and caches a value in sessionStorage; absent store code grants access. An attacker can bypass browser checks and call Firestore directly if rules permit. | New app; server-verified identity and server/rules authorization |
| BP-SEC-02 | Critical | `Homepage.jsx` listens to all orders and filters by store in the browser. A broad ruleset exposes all merchants' orders and user information. | New app; tenant-constrained queries and rules, no global read |
| BP-ORD-01 | High | `OrderService.createOrders` writes a separate order document for each product, serially; `saveOrder` swallows errors; returning empty array is truthy to caller. Partial writes can present as success. | New app; atomic order aggregate and explicit failure |
| BP-ORD-02 | High | Checkout sends client total and `instore` method; creation rebuilds from product items but does not validate price, stock or merchant. Concurrent orders can collide in displayed number. | New app; price snapshot and idempotent transaction |
| BP-ANA-01 | High | `StatsController` queries all visits/orders in some paths, compares `storeId` to JSON string in one listener, counts each item document as an order, and sums product prices as revenue without payment/refund semantics. | New app; definitions and tenant filters first |
| BP-REC-01 | High | Receipt timestamp is `new Date()` at render; source orders only survive in route state; printing uses browser `window.print()`. Revisit/refresh can lose receipt, and reprint time can differ. | New app; persisted receipt/order snapshot and print recovery |
| BP-AUTH-01 | High | `AuthPages` stores user objects in sessionStorage; `UserController` reads/writes Firestore by caller-provided ID, without Firebase Auth sign-in in the flow. OTP server uses in-memory Map and `Math.random`; server functions return `userId` string but admin wrapper expects `response.verified`. | New app; provider auth or secure phone verification and membership checks |
| BP-OPS-01 | High | Backend implementations exist under ignored `backend/`; API and standalone Express variants duplicate OTP; env files and Firebase debug log are present. Root source does not establish which is deployed. | Inventory accounts and choose one supported deployment path |
| BP-DOM-01 | Medium | Hardcoded stores coexist with Firestore products; order IDs, document IDs, store IDs, timestamps and price fields have inconsistent shapes. | New app; normalize IDs, currency and event timestamps |
| BP-UX-01 | Medium | Route, page, component and CSS conventions vary; many CSS colors are hardcoded; keyboard/focus states and reduced-motion are not systematically specified. | Gradual token migration and accessible component standards |

Full register: [known issues](../09-quality/known-issues.md).
