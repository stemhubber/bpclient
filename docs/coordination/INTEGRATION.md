# Integration

How branches come together, and what must be checked before each merge. Passing tests on two branches separately does not make them compatible: check them together.

## Current order

All pilot work is one stack. Each branch targets the one below it, and the owner merges from the bottom up:

1. `pilot-baseline` into `pilot` (PR #1)
2. `pilot-1-1-emulators` (PR #2)
3. `pilot-1-2-bundle` (PR #3)
4. `pilot-1-3-domain` (PR #4)
5. `pilot-1-4-sample-data` (PR #5)
6. `pilot-1-5-checks` (PR #6)
7. `pilot-1-6-quality` (PR #7)
8. `pilot-docs` (pull request into `pilot-1-6-quality`)

When a branch is merged and deleted, GitHub moves the next pull request onto `pilot`. Fixes to a lower branch are merged upward (not rebased), so nobody force-pushes. `main` is never a target: Vercel publishes it.

## Shared contracts

| Contract | Defined in | Used by | Rule |
|---|---|---|---|
| Order rules and data shapes | `src/domain/` | The app, `functions/` (bundled), the sample data | Changing a function's inputs or outputs means updating every user and the shared [price cases](../../src/domain/price-cases.json) |
| Error form `{ code, message, details }` | `src/domain/errors.js`, `functions/src/api.js` | Every route and screen | Never change the form; add codes only |
| Firestore layout | [pilot architecture, section 4](../03-architecture/pilot-architecture.md), `functions/scripts/sample-data.js` | Rules, routes, rules tests, sample data | Change all four together. No migrations exist yet; there is no live pilot data |
| Old data shape | `toLegacyRows` in `src/domain/orders.js` | Old screens | Old screens must keep showing every order until step 8 |
| The PR gate's records | `.claude/hooks/pr-gate.mjs`, `scripts/quality.mjs` | Every pull request from Claude Code | Record names and fields change together with the skills |
| The project switch | `src/services/firebase.js` | Every local run and test | Local runs must never reach a live project |

## Before every merge

1. Rebase nothing. Merge the target into your branch, and read what changed in it since you branched (`git log <your-branch>..<target>`).
2. Resolve conflicts on purpose. For documents, keep both sides' facts and remove duplicates (see [CONFLICTS.md](CONFLICTS.md)).
3. Run `npm run check` and `npm run quality -- --base <target>` on the merged result.
4. If you touched `src/domain`, also run the functions tests: the server uses the same rules through the bundle.
5. Reconcile `CHANGELOG.md`, the handover table, [ACTIVE-WORK.md](ACTIVE-WORK.md) and [WORK-LOG.md](WORK-LOG.md).
6. Implementation finished is not integration finished: a work item is done when it is merged, checked on the merged result, and recorded.

## Things to know

- `functions/lib/` is built, not committed. Rebuild it after switching branches (`npm run test:functions` does).
- `node_modules` stays across branch switches. `npm run dev` installs when a package is missing; after a version change, run `npm ci` yourself.
- The rules tests need ports 8080, 9099 and 9199 free ([LEARNINGS.md](../LEARNINGS.md)).
