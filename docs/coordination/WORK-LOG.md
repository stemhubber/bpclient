# Work log

Handover records, newest first. Add one at the end of every substantial session, and read the latest one for your area before you start. Keep each entry short; link to pull requests, commits and docs rather than repeating them.

Template:

```markdown
## <date> - <WORK-ID> - <one-line objective>
- Branch:
- Completed:
- Not finished:
- Files changed (main ones):
- Discoveries (moved to LEARNINGS.md if reusable):
- Decisions (moved to DECISIONS.md):
- Risks and open questions:
- Depends on:
- Next steps:
```

## 26 Dec 2026 - BP-DEBT-BUILD - Vercel's builds

- **Branch:** `pilot-build-fix`, from `pilot-docs`. Issue #13.
- **Found:** a PR preview's Vercel log shows `CI=true` turning ESLint warnings in 11 old-screen files into errors. This is why every Vercel build failed, `main` included.
- **Done:** removed unused values and imports; marked six `useEffect` dependency warnings as reviewed, each with why listing the dependency would loop or change the screen; `npm run check` and `scripts/deploy.sh` build with `CI=true`. `CI=true react-scripts build` compiles.
- **Not tested:** the screens were not opened in a browser (no behaviour was meant to change); the Vercel preview will show whether Vercel now builds.
- **Next steps:** the owner decides how the fix reaches `main` (`main` has 12 warning files, one more than the pilot stack).

## 26 Dec 2026 - BP-QG, BP-DOCS - Pushed, PR #7, review comments, issues

- **Done, with the owner's approval (23 Dec):** pushed the review fixes to PRs #1 to #6 and posted each review as a comment; ran the full pre-PR review on `pilot-1-6-quality` and opened PR #7; created issues #8 to #12 (step 2) and #13, #14 (debt).
- **PR #7's own review** found 6 problems in the PR gate and the quality gate. All are fixed in `92b284f`, with tests for the gate: flags read from quoted text, other spellings of `main`, `--help` and launchers skipping the gate, copied flagged lines not counted, line numbers off on uncommitted work, and self-overlapping duplication. Left open (note): the quality gate's own test run leaves out `tests/tools`; `npm run check` runs them.
- **Discoveries:** PR #1 still fails the gate (3 hotspots in the first PR gate, which #7 reviews; 42.2% coverage on the old screens). Vercel's builds fail on `main` (25 Oct) and on every PR preview; the cause needs the Vercel log (KI-05).
- **Next steps:** the owner merges #1 to #7 and the docs PR in order, and reads the Vercel log. Step 2 starts with issue #8.

## 22 Dec 2026 - BP-DOCS - Project documentation for continuity

- **Branch:** `pilot-docs`, from `pilot-1-6-quality`.
- **Completed:**
  - AGENTS.md, plus CLAUDE.md, which imports it;
  - docs/ARCHITECTURE, LEARNINGS, DECISIONS (with ADR-005 and ADR-006), CONVENTIONS, TESTING, ROADMAP and KNOWN-ISSUES;
  - CHANGELOG.md;
  - these coordination files;
  - a README rewrite, with the Create React App boilerplate replaced by a link;
  - pointers from the superseded October docs.
- **Not finished:** GitHub Issues are not set up (the owner decides; the repo is public).
- **Discoveries:** the strict `CI=true` build fails on `main` too; `twilio`, `@vonage/server-sdk` and `react-chartjs-2` are unused in `src`; the old app's sign-in depends on a Render server; the live rules are unknown (KI-01).
- **Risks:** documents state facts as of 22 Dec 2026; check them against the code before relying on them.
- **Next steps:** the owner reviews, then pushes and opens a PR stacked on `pilot-1-6-quality`.

## 22 Dec 2026 - BP-QG - Code review and quality gate, and a review of PRs #1 to #6

- **Branch:** `pilot-1-6-quality`, from `pilot-1-5-checks`.
- **Completed:**
  - `bitepilot-code-review` and `bitepilot-quality-gate` skills;
  - `npm run quality`;
  - the PR gate now needs three records, matched to the commit and base;
  - a GitHub `quality` job and gate tests.
  - Reviewed PRs #1 to #6 with both skills. Fixes are in "Fix review findings" commits on each branch, merged up the stack, and **not pushed**.
- **Not finished:** pushing, PR #7 and review comments on GitHub wait for the owner (public repo).
- **Discoveries:** the quality gate caught a slow regex in its own gate fix, which would have timed the hook out (LEARNINGS.md, "The PR gate").
- **Decisions:** ADR-005.
- **Left open:** KI-02 to KI-04 and KI-13 (KNOWN-ISSUES.md). PR #1 is below 80% coverage on new code, because the old screens have no tests.
- **Next steps:** the owner approves the push, then PR #7 into `pilot-1-5-checks`.

## 22 Dec 2026 - BP-PILOT-S1 - Handover baseline and step 1

- **Branches:** six stacked branches; PRs #1 to #6.
- **Completed:** tasks 1.1 to 1.5, each meeting its "Done when" line on the emulators only. See [handover, section 9](../10-delivery/handover.md) for what was not tested.
- **Next steps:** the owner merges #1 to #6 in order. Step 2 starts from the top of the stack.
