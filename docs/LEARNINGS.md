# Learnings

Verified, reusable knowledge that cost time to find. Each entry says how it was found and where it matters. Product lessons from the October audit are in [10-delivery/learnings-and-principles.md](10-delivery/learnings-and-principles.md).

Add an entry only when the next person would otherwise lose time on it. Remove an entry when it stops being true.

## Firebase and the emulators

- **A `demo-` project ID can only reach emulators.** The emulators and SDKs refuse real services for it, so it is the safety net for rule 1. Every script checks the ID starts with `demo-` ([functions/scripts/reset.js](../functions/scripts/reset.js)).
- **This computer has Google default credentials from another tool.** `firebase-admin` picks them up silently. The reset hides them (`APPDATA`, `HOME` and `CLOUDSDK_CONFIG` pointed at an empty folder, `METADATA_SERVER_DETECTION=none`, `GOOGLE_APPLICATION_CREDENTIALS` removed). A dummy credential does not work: the Firestore admin client rejects it.
- **Check that a port really is an emulator before deleting anything.** Firestore's emulator answers `Ok` on `/`, and Auth's answers with `authEmulator`. The reset checks both before clearing data.
- **Other projects on this computer run emulators on the same default ports** (8080, 4400, 9199). Then `npm run check`'s rules step fails with "Firestore Emulator has exited with code: 1". Never stop the other session's processes. Run the rules tests with a temporary copy of `firebase.json` that uses other ports, passed with `--config`; the tests and the reset read the hosts from the environment the CLI sets.
- **The functions emulator gives up loading after 10 seconds by default.** A first start here took 97 seconds. `npm run dev` sets `FUNCTIONS_DISCOVERY_TIMEOUT=60`.
- **The emulator reloads a function whenever `functions/lib/` changes, even with identical bytes,** and a reload can take a minute here. [functions/build.mjs](../functions/build.mjs) therefore writes only changed files, through a temporary file and a rename.
- **Firestore's web `setDoc` promise waits until the server confirms.** It rejects only on permanent errors (such as permission denied), when nothing was written. So "the first write succeeded but the page saw an error" does not happen without a reload, and a timeout of your own would create exactly that case.
- **`$RESOURCE_DIR` in `firebase.json` hooks works on Windows.** The CLI runs hooks through `cross-env-shell` (see `firebase-tools/lib/deploy/lifecycleHooks.js`).

## Build and tests

- **`CI=true` makes `react-scripts build` treat warnings as errors, and Vercel sets `CI=true`.** A PR preview's build log (26 December 2026) showed Vercel stopping on the old screens' warnings, which is why every Vercel build failed. `npm run check` and `scripts/deploy.sh` now build with `CI=true` too, so a warning fails before it reaches Vercel. Before the fix, a strict build failed on `main` and on `pilot-baseline` alike (checked 22 December 2026). `npm run check` builds with `CI=false`. Whether Vercel sets `CI` is unknown.
- **Node's own source-map support for coverage puts lines about two places off for esbuild bundles.** [scripts/quality.mjs](../scripts/quality.mjs) measures the bundle and maps it back with the bundle's source map instead.
- **Jest lists statements only; Node's coverage lists every line of a function, closing brackets too.** When merging coverage, the first report to cover a file decides which of its lines count. Otherwise Node's zeros override Jest's results.
- **ESLint 8 skips folders that start with a dot** (such as `.claude`), even with ignoring turned off. Use `ignorePatterns: ["!.claude/"]`.
- **`eslint-plugin-sonarjs` 4 calls `SourceCode#getRange` and `getLoc`, which only ESLint 9 has.** The quality script adds them for ESLint 8 (`node.range`, `node.loc`). The rules that need TypeScript type information do nothing on plain JavaScript.
- **`react-router-dom` 7 and the Firebase SDK make component tests heavy.** Logic that must be tested lives in plain functions in `src/domain`, for example `checkoutPayload` and `customerMessage`. Mock `firebase/*` modules, as [src/services/firebase.test.js](../src/services/firebase.test.js) does, and never let a test reach a real project.

## Windows and shells

- **Git Bash rewrites environment values that contain `/` as paths.** `TZ=America/New_York` does not reach Node. Set them in PowerShell (`$env:TZ = ...`).
- **In JavaScript, `"C:\Program Files"` is `C:Program Files`.** Write `"C:\\Program Files"`.
- **This computer sometimes stalls Node for minutes.** A build and an install once hung for hours when run together. Run heavy jobs one at a time, in the background, with time limits.
- **Files are checked out with Windows line endings.** Scripts that edit files by matching text must match `\r\n` too.

## The PR gate

- **A Claude Code hook that runs past its time limit lets the command through.** A slow regular expression in [.claude/hooks/pr-gate.mjs](../.claude/hooks/pr-gate.mjs) is therefore a way past the gate. A pattern for `gh`'s flags once took 795 ms on 90 characters and grew exponentially. Patterns there must match only one way; [tests/tools/pr-gate.test.mjs](../tests/tools/pr-gate.test.mjs) and the quality gate's slow-regex rule guard this.
- **The hook sees the whole command before it runs.** Record a review in a separate command from `gh pr create`, and commit before recording, because any new commit cancels the record.
- **In `gh api`, `-H` is a header, not the head branch.** The branch is the `head=` field.

## The old app

- **`StoreController` stores are code, not data,** with real businesses' details. Order store IDs are sometimes numbers and sometimes strings; [storeIdVariants](../src/domain/orders.js) matches both.
- **Old orders may be one document per item.** `toLegacyRows` and `receiptTotalCents` handle both forms. Do not assume every `orders` document is a whole order.
