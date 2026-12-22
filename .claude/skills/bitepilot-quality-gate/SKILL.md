---
name: bitepilot-quality-gate
description: Runs BitePilot's SonarQube-style quality gate on a branch's new code (SonarSource's JavaScript rules for bugs, vulnerabilities, security hotspots and code smells, plus coverage, duplication and maintainability rating), fixes what it finds, and records the pass the PR gate needs. Use it for every pull request in this repo (pre-pr-review runs it), when asked about code quality, SonarQube, coverage, duplication, complexity or code smells, and when the PR gate reports that no bitepilot-quality-gate pass is recorded. Run it again after any new commit.
---

# BitePilot quality gate

`scripts/quality.mjs` measures a branch's new code the way SonarQube does for a pull request:

- **New code** is every line the branch adds or changes since it left the base.
- **An issue is new** when it sits on a changed line and was not already on the base.
- **Issues come from SonarSource's own JavaScript rules** (`eslint-plugin-sonarjs`, the rules SonarQube runs), plus the app's React rules.

The conditions are SonarQube's default "Sonar way" gate. Settings, and the reason for each exclusion, are in `quality.config.json`.

| Condition | Needed |
| --- | --- |
| New bugs | 0 |
| New vulnerabilities | 0 |
| Security hotspots reviewed | 100% |
| Maintainability rating (code smell debt / time to write the code) | A, at most 5% |
| Coverage on new code (lines and branches) | at least 80% |
| Duplicated lines on new code | at most 3% |
| App tests and functions tests | pass |

As in SonarQube, coverage and duplication are skipped when the branch adds fewer than 20 lines of code.

The code review (`bitepilot-code-review`) is a separate check: a branch can pass this gate and still be wrong. A pull request needs both.

## 1. Run it

Commit first. Then, from the repo root:

```bash
npm run quality -- --base <base>
```

`<base>` is the branch the PR merges into, as a local branch name, such as `pilot` or the branch below in a stack. The run takes about a minute; most of it is the tests, which it runs with coverage. Add `--no-coverage` for a quick look at the issues only. A run without coverage never passes.

## 2. Work through the report

Fix the cause, not the number:

- **Bug or vulnerability:** confirm it in the code. If it is real, fix it and add a test that fails without the fix. If it is a false positive, accept it (below) and say why.
- **Security hotspot:** decide whether the code is safe in its context. Fix it if not. If it is safe, accept it with the review as the reason, for example `reviewed: the command is fixed text, no user input reaches it`.
- **Code smell:** fix it when it is cheap and in scope. Split functions over the cognitive complexity limit (15) rather than accepting them.
- **Coverage:** write tests that check behaviour on the uncovered lines the report lists. A test that only runs lines without checking results does not count.
- **Duplication:** extract the shared code, unless the copies are meant to change separately.

**Accepting an issue:** put `// eslint-disable-next-line <rule> -- <reason>` above the line. The report then lists it under "Accepted" with the reason, for reviewers to check. An accept without a reason still counts against the gate.

Never lower a threshold, add a coverage exclusion, turn a rule off, or skip or weaken a test to get a pass. A change to `quality.config.json` or `scripts/quality.mjs` needs the owner's agreement, and the report warns about it. If the gate cannot pass without one, stop and ask.

## 3. Record it

When the gate passes on a clean commit:

```bash
npm run quality -- --base <base> --record
```

It refuses with uncommitted changes, and records nothing unless every condition passes. Any new commit cancels the record, so run it again after the last commit.

## 4. Report

Put this in the PR description, and tell the user the same:

```markdown
### Quality gate (bitepilot-quality-gate)
<the condition table from the report>
- Fixed: <issues fixed, tests added>
- Accepted: <rule, file:line, reason; or none>
```

The same gate runs on GitHub for every pull request (the `quality` job in `.github/workflows/checks.yml`). It can fail there if GitHub's free minutes have run out. In that case the local run counts; paste its table into the PR.
