# ADR-006: One copy of the order rules, bundled into the server

- **Date:** 22 December 2026 (task 1.2)
- **Status:** In effect

## Context

The pilot architecture ([section 10](../03-architecture/pilot-architecture.md)) wants the phone and the server to agree on prices, steps and money. The app is Create React App, with its code under `src/`. Firebase functions deploy only their own folder (`functions/`), and run Node 22 with CommonJS.

## Decision

The rules live in [src/domain/](../../src/domain/) as plain ES modules, with no React and no Firebase. [functions/build.mjs](../../functions/build.mjs) uses esbuild to bundle `functions/src` and `src/domain` into `functions/lib/index.js`, leaving installed packages outside the bundle. The functions tests run against the built bundle, and the shared cases in [src/domain/price-cases.json](../../src/domain/price-cases.json) run on both sides.

## Alternatives considered

- **Copy the rules into `functions/`:** two copies drift apart.
- **An npm workspace or shared package:** more moving parts for one small folder, and a change to how Create React App and the functions install.
- **TypeScript project references:** the code is JavaScript.

## Trade-offs and consequences

- `functions/lib/` must be built before the emulator or a deploy can load it. `npm run dev`, the functions tests and the `firebase.json` predeploy hook all build it. Starting `firebase emulators:start` by hand on a fresh clone does not.
- Nothing in `src/domain` may import React, Firebase or browser APIs.
- Stack traces from the server point at `lib/index.js` unless source maps are turned on at runtime. A source map is written, but not turned on.
