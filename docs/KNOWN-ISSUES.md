# Known issues

Confirmed problems and limits in the code **as it is now**, plus open unknowns, kept apart. Checked on 22 December 2026 on the `pilot` branch stack. The October register ([09-quality/known-issues.md](09-quality/known-issues.md)) is the earlier audit; its IDs (BP-...) are reused here where an issue is still open.

**Confirmed** means seen in the code or reproduced with a command. **Unknown** means it needs a live system or the owner. A suspicion goes under Unknown until it is checked.

## Most urgent

| ID | Status | Issue | Impact | Next step |
|---|---|---|---|---|
| KI-01 | **Unknown, urgent** | Who can read the live project `order-sys-ba469`? Its rules are not in the repo, and nobody has checked them | If reads are open, every customer's name and phone number in `orders` and `users` is exposed today | Owner checks the rules in the Firebase console |

## Confirmed, old app (replaced in step 8 unless fixed sooner)

| ID | Issue | Where | Impact | Workaround or plan |
|---|---|---|---|---|
| BP-SEC-01 | The admin and kitchen screens are guarded only by an MD5 check in the browser and `sessionStorage`, and a store with no code lets everyone in | [src/auth/AdminAuthWrapper.jsx](../src/auth/AdminAuthWrapper.jsx) | Anyone can open owner screens. Real protection depends on the unknown live rules (KI-01) | Real sign-in and roles: task 4.1 |
| BP-AUTH-01 | Customer sign-in is a phone code from an outside server, then a profile in `sessionStorage`; no Firebase Auth | [src/services/UserController.js](../src/services/UserController.js) | Identity is not checked by Firestore | Pilot sign-in: task 4.1 |
| KI-02 | Order numbers are "orders seen so far + 1", counted in the browser (already so on `main`) | [src/services/OrderService.js](../src/services/OrderService.js) | Two customers ordering together can get the same number | Server numbering: task 2.1 |
| KI-03 | Checkout waits for ever with no connection: Firestore's `setDoc` waits for the server, and there is no time limit or offline message | `OrderService.createOrder`, [src/views/CheckoutPage.jsx](../src/views/CheckoutPage.jsx) | The customer sees "Processing order..." and cannot retry | Task 3.3 (lost connection) |
| KI-04 | Orders store the customer's name and user ID, which is their phone number | [src/domain/orders.js](../src/domain/orders.js) `buildOrder` | Anyone who can read orders sees the details | Pilot keeps details in `contacts` (section 4) |
| KI-05 | Old screens had ESLint warnings, and Vercel builds with `CI=true`, which turns them into errors. Every Vercel build failed: `main` since at least 25 October 2026, and every PR preview (confirmed from a build log, 26 December 2026) | 11 files on the pilot stack; 12 on `main` | The live site cannot be updated from `main` | **Fixed on `pilot-build-fix`** (issue #13); `npm run check` now builds with `CI=true`. `main` keeps failing until the fix reaches it, which only the owner can do |
| KI-06 | Checkout shows totals as plain numbers (`R47.5`), while the receipt shows `R47.50` | `calculateTotal` in [src/main/Homepage.jsx](../src/main/Homepage.jsx) | Looks wrong; the amount is right | New screens: step 3 |
| KI-07 | `openImageGallery` never resolves or cleans up, and nothing calls it (the owner's unfinished photo picker) | [src/utils/imageGallery.js](../src/utils/imageGallery.js) | None until something calls it | Owner's work; do not finish it without asking |
| KI-08 | `twilio`, `@vonage/server-sdk` and `react-chartjs-2` are app dependencies that nothing in `src` imports | [package.json](../package.json) | Bigger installs; the server SDKs do not belong in a browser app | Remove after checking `backend/` no longer needs them (owner). Issue #14 |
| KI-09 | QR images come from `api.qrserver.com`, an outside service | [src/views/businessManager/PrintModal.jsx](../src/views/businessManager/PrintModal.jsx) | Depends on a third party; it sees every shop link | Task 5.4 |
| KI-10 | Stores are hard-coded, with real businesses' details | [src/services/StoreController.js](../src/services/StoreController.js) | Store changes need a code change and a deploy | Pilot shops in Firestore |

Fixed since the October audit, in the baseline (PR #1): the order listener is scoped to one store (was BP-SEC-02); one document per order (was BP-ORD-01); the receipt time comes from the order (was BP-REC-01).

## Confirmed, pilot and tools

| ID | Issue | Impact | Plan |
|---|---|---|---|
| KI-11 | The old screens show nothing on the emulators: the rules refuse all reads | Old screens cannot be tried locally | Reading rules: task 2.4 |
| KI-12 | The sample data is dated 22 December 2026. From 20 January 2027, its 30-day records are past their removal date | Screens that hide expired records will hide them | Move the dates when that matters |
| KI-13 | `npm run dev` cannot report a stopped rebuild watcher while the session runs (it waits on the emulators). On Windows, Ctrl+C may end with npm's error banner | A crashed watcher shows only esbuild's own output | Left open; Ctrl+C is not tested |
| KI-14 | Firebase emulators from other projects on this computer can hold the default ports | `npm run check`'s rules step fails | Run the rules tests on other ports ([LEARNINGS.md](LEARNINGS.md)) |
| KI-15 | Starting `firebase emulators:start` by hand on a fresh clone fails to load the functions: `functions/lib` is built only by `npm run dev`, the tests or a deploy | Confusing first run | Use `npm run dev` |
| KI-16 | The quality gate's rule types are copied by hand; a few may differ from SonarQube's | A rule may block or pass differently than SonarQube would | [ADR-005](decisions/ADR-005-pr-gate-and-quality-gate.md) |

## Unknown, needs checking

| ID | Question | Who |
|---|---|---|
| BP-INT-01 | What runs on `mapss-s29y.onrender.com`, who owns it, and what it costs | Owner |
| BP-DATA-01 | Which shops take real orders today, and what data exists | Owner (handover, section 6) |
| KI-17 | Vercel's other build settings for `main` (no `vercel.json` in the repo), and which build the live site serves now that new builds fail (KI-05) | Owner, from the Vercel dashboard |
| KI-18 | Whether scheduled functions work in `africa-south1` | Step 6, by a real deploy |
| KI-19 | Whether `scripts/deploy.sh` works past its early refusals: it has never run | Step 6 |
