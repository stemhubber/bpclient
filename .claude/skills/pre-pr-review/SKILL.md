---
name: pre-pr-review
description: Reviews a BitePilot branch before a pull request is created, by running the checks, the bitepilot-code-review skill and the bitepilot-quality-gate skill, then records the pass that the PR gate checks for. Use it before every pull request in this repo, whenever someone asks to open, create or raise a PR, when `gh pr create` is blocked by the PR gate, or when asked to review changes before merging. Run it again after any new commit.
---

# Pre-PR review

Creating a pull request from Claude in this repo is blocked until three passes are recorded for the exact commit, against the PR's base branch:

1. `bitepilot-code-review`: bugs, holes and breaks from the architecture.
2. `bitepilot-quality-gate`: the SonarQube-style gate on new code.
3. This review, which records last and refuses unless the other two are recorded.

The gate also refuses a pull request with no `--base`, or with `main` as its base.

The gate only checks that the passes were recorded. Their value comes from doing them properly, so never record a review you did not finish. This skill does not permit pushing or opening the PR; that still needs the user's request.

## 1. Set the scope

1. Commit the work first. The review covers a commit, not loose edits.
2. Find the base branch the PR will merge into. For pilot work it is `pilot`, or the branch below in a stack. It is never `main`. Use the same base in every step.
3. Read `git log <base>..HEAD` and `git diff <base>...HEAD`.

If the diff mixes unrelated work, say so and suggest splitting it.

## 2. Run the checks

```bash
npm run check
```

It runs the app tests, the functions tests, the PR gate's tests, the build into a temporary folder, and the rules tests against the emulators, then lists every result. A failure on code you did not touch still gets reported. Never skip, delete or loosen a test to get a pass.

## 3. Run the code review

Follow the `bitepilot-code-review` skill to the end, including its record step.

## 4. Run the quality gate

Follow the `bitepilot-quality-gate` skill to the end, including its record step.

Do the code review first: its fixes add commits, and any new commit cancels the quality record. If the quality gate's fixes add commits, record the code review again for the new commit, after checking what changed.

## 5. Record it

Only when every check passes and both passes are recorded for HEAD:

```bash
node .claude/hooks/pr-gate.mjs record --base <base> --summary "<checks run, findings fixed, findings left>"
```

It refuses if tracked files have uncommitted changes, or if either pass is missing, failed, or recorded for another commit or base.

## 6. Report

Put this in the PR description, and tell the user the same:

```markdown
## Review before PR
- Checks: <each check and its result, and any that do not exist yet>
- Not tested: <list>

<the "Code review" block from bitepilot-code-review>

<the "Quality gate" block from bitepilot-quality-gate>
```

If the gate itself is broken, tell the user. Do not edit the gate, its settings or its records to get a PR through.
