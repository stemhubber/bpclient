---
name: bitepilot-code-review
description: Reviews a BitePilot branch or pull request for bugs, security and privacy holes, and breaks from the pilot architecture, then records the pass the PR gate needs. Use it for every pull request in this repo (pre-pr-review runs it), when asked to review a PR, a branch or a diff, and when the PR gate reports that no bitepilot-code-review pass is recorded. Run it again after any new commit.
---

# BitePilot code review

This review looks for what a person would catch: wrong results, holes, and breaks from the agreed design. Measured quality (rule issues, coverage, duplication) is the `bitepilot-quality-gate` skill's job. A pull request needs both.

The PR gate only checks that a pass was recorded for the exact commit. Never record a review you did not finish.

## 1. Set the scope

1. The review covers a commit, so commit the work first.
2. Find the base the PR merges into. For pilot work it is `pilot` or, in a stack, the branch below. It is never `main`.
3. Read `git log <base>..HEAD` and the whole of `git diff <base>...HEAD`, then enough of the surrounding code to judge each change. For an open PR, `gh pr diff <number>` shows the same diff.
4. Find the task in `docs/10-delivery/handover.md`. Read the matching sections of `docs/03-architecture/pilot-architecture.md`, and of `docs/05-design/screens.md` for screen work.

If the diff mixes unrelated work, say so and suggest splitting it.

## 2. Find bugs

Run the built-in `code-review` skill at medium effort against the base: `medium <base>...HEAD`, or `medium <PR number>` for an open PR. If it is not available, do that pass yourself.

Then read the diff again with these questions:

- **Inputs:** what happens with empty, missing, zero, negative, very large, duplicated or badly typed input? What if the same request comes twice?
- **Failure:** what happens when a network call, the database or the clock fails or is slow? Does the person see the truth, or a false success?
- **Time:** what happens at midnight in Johannesburg, across opening hours that pass midnight, and on a computer set to another time zone?
- **Order:** what happens if two people act on the same order at once?
- **Tests:** would each new test fail without the change? Does anything new go untested?

## 3. Check the BitePilot rules

Go through this list. Skip a line only when the diff cannot affect it.

**Money and orders**
- Amounts are whole cents. The server works out every price, fee and total from its own data.
- Sending the same request twice changes nothing the second time.
- Changes that belong together happen in one transaction.
- Steps follow the architecture, section 6. Placed items and `totalCents` are never edited. A swap never raises `dueCents`.
- Days use `Africa/Johannesburg`.

**Access**
- Browsers never write to the database.
- Every server request checks the person's role **in that shop**, from the membership record.
- One shop can never read or change another's data. A test tries it.
- `trackId` and the handover code appear only where section 4 allows, and never in logs or staff screens.
- New collections have a rule and a rules test.

**People's details**
- Names, phone numbers, addresses and notes are not on orders or tracking records, in logs, in web addresses or in error messages.
- Anything new that holds details has a removal date and is listed in section 4. If it changes what customers were told, the privacy draft changes too.
- The diff, test data included, holds no keys, passwords, `.env` files or real people's details. The Firebase web `apiKey` is not a secret.

**Screens**
- They match `docs/05-design/screens.md`, with loading, empty, error, offline and not-allowed states.
- Nothing shows success after a failed or lost request.
- They work at 360 px wide and by keyboard, with contrast of at least 4.5 to 1 and touch targets of at least 44 px.
- Wording is plain, with no emoji.

**Safe to release**
- Tests and local runs can never reach `order-sys-ba469` or another live project.
- `testerMode` is not `true` in `MenuManager.jsx`.
- The old links `/store/{id}` and `/menu/{id}` still work, and so do the old screens until step 8.
- Any new package is needed, maintained, not a duplicate and licensed for its use.
- The handover table and any affected document are updated.

## 4. Confirm each finding

A finding counts only when you can point at the code and say what goes wrong, for which input. Where you can, prove it with a failing test or a command. Drop guesses, and anything the code already handles. Never record a finding you could not confirm.

Sort what is left:

- **Blocking:** wrong money; lost or duplicated orders; access or privacy holes; secrets; broken builds or tests; a break from the architecture that nobody approved.
- **Should fix:** a real problem with limited harm.
- **Note:** everything else. Keep these few.

## 5. Fix

Fix the blocking findings, and the others when the fix is small and in scope. Add a test that fails without each fix. Commit, rerun the checks, and review what changed.

If a blocking finding needs the owner's decision, stop and ask. Do not downgrade it to get through.

## 6. Record it

Only when nothing blocking is left:

```bash
node .claude/hooks/pr-gate.mjs record-code-review --base <base> --summary "<findings fixed, findings left, with file:line>"
```

It refuses if tracked files have uncommitted changes. Any new commit cancels the record.

## 7. Report

Put this in the PR description, and tell the user the same:

```markdown
### Code review (bitepilot-code-review)
- Fixed: <finding, file:line, and the test that now covers it; or none>
- Left open: <finding, why, and who decides; or none>
- Checked and fine: <the risky areas you looked at>
```
