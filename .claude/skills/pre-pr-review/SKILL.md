---
name: pre-pr-review
description: Reviews a BitePilot branch before a pull request is created, then records the pass that the PR gate checks for. Use it before every pull request in this repo, whenever someone asks to open, create or raise a PR, when `gh pr create` is blocked by the PR gate, or when asked to review changes before merging. Run it again after any new commit.
---

# Pre-PR review

Creating a pull request from Claude in this repo is blocked until this review is recorded for the exact commit. The gate only checks that a review was recorded. The value comes from doing it properly, so never record a review you did not finish.

This skill does not permit pushing or opening the PR. That still needs the user's request.

## 1. Set the scope

1. Commit the work first. The review covers a commit, not loose edits.
2. Find the base branch the PR will merge into. For pilot work it is `pilot`, not `main`.
3. Read the whole diff: `git diff <base>...HEAD`, plus the commit list. Read enough of the surrounding code to judge each change.
4. Name the task it belongs to in `docs/10-delivery/handover.md`, and read the matching sections of `docs/03-architecture/pilot-architecture.md`.

If the diff mixes unrelated work, say so and suggest splitting it.

## 2. Run the checks

Run the ones that exist, at the same time where they don't depend on each other:

- App tests: `npm test -- --watchAll=false`
- Build, without overwriting `build/`: set `BUILD_PATH` to a temporary folder and `CI=false`, then `npm run build`
- `functions/` tests
- Rules tests, against the emulators only

A failure on code you did not touch still gets reported. Never skip, delete or loosen a test to get a pass. List any check that does not exist yet.

## 3. Review the code

Run the built-in `code-review` skill at medium effort against the base branch. If it is not available, review the diff yourself for bugs. Confirm each finding in the code before accepting it.

Then go through this list. Skip a line only when the diff cannot affect it.

**Money and orders**
- Amounts are whole cents. The server works out every price, fee and total from its own data.
- Sending the same request twice changes nothing the second time.
- Changes that belong together happen in one transaction.
- Steps follow section 6. Placed items and `totalCents` are never edited. A swap never raises `dueCents`.
- Days use `Africa/Johannesburg`.

**Access**
- Browsers never write to the database.
- Every server request checks the person's role **in that shop**, from the membership record.
- One shop can never read or change another's data. There is a test that tries.
- `trackId` and the handover code appear only where section 4 allows, and never in logs or staff screens.
- New collections have a rule and a rules test.

**People's details**
- Names, phone numbers, addresses and notes are not on orders or tracking records, in logs, in web addresses, or in error messages.
- Anything new that holds details has a removal date, and is listed in section 4. If it changes what customers were told, the privacy draft changes too.
- No keys, passwords, `.env` files or real people's details in the diff, including test data. The Firebase web `apiKey` is not a secret.

**Screens**
- Matches the design in `docs/05-design/screens.md`. Loading, empty, error, offline and not-allowed states exist.
- No false success after a failed or lost request.
- Works at 360 px wide and by keyboard. Contrast at least 4.5 to 1, touch targets at least 44 px.
- Plain wording, no emoji.

**Safe to release**
- Nothing can reach `order-sys-ba469` or another live project from tests or local runs.
- `testerMode` is not `true` in `MenuManager.jsx`.
- Old links `/store/{id}` and `/menu/{id}` still work.
- New packages are needed, maintained and not duplicates.
- The handover table and any affected document are updated.

## 4. Sort and fix

- **Blocking:** wrong money, lost or duplicated orders, access or privacy holes, secrets, broken builds or tests, or a break from the architecture nobody approved.
- **Should fix:** real problems with limited harm.
- **Note:** everything else. Keep these few.

Fix the blocking ones, and the others when the fix is small and in scope. Commit, then rerun the checks and re-review what changed. If a blocking finding needs the user's decision, stop and ask. Do not downgrade it to get through.

## 5. Record it

Only when every check that exists passes and nothing blocking is left:

```bash
node .claude/hooks/pr-gate.mjs record --base <base> --summary "<checks run, findings fixed, findings left>"
```

It refuses if tracked files have uncommitted changes. Any new commit cancels the record, so run the review again on what changed.

## 6. Report

Put this in the PR description, and tell the user the same:

```markdown
## Review before PR
- Checks: <each check and its result, and any that do not exist yet>
- Fixed during review: <list or none>
- Left open: <list or none>
- Not tested: <list>
```

If the gate itself is broken, tell the user. Do not edit the gate, its settings or its record to get a PR through.
