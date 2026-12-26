# Active work

A **snapshot** of engineering work, carried with the branches. It is not live shared state: a branch only sees what was committed to it, so work on other branches, worktrees or computers may be missing here.

**Where to look first:** GitHub, which every session can see.

- **Pull requests:** `gh pr list --state open`. Every pull request is a work item.
- **Issues:** `gh issue list`. Work that has no pull request yet has an issue titled with its WORK-ID: step 2 is #8 to #12, and two debt items are #13 and #14. Comment on the issue when you take it. The repo is public, so write nothing private there.

**To register work:** pick a WORK-ID (`BP-<area>-<name>`), add a row below on your branch, and once you have a pull request, put the WORK-ID in its title or description. Update the row when the status changes. Remove it once the work is merged and recorded in [WORK-LOG.md](WORK-LOG.md).

Last updated: 26 December 2026, by a Claude Code session on `pilot-docs`.

| Work ID | Agent or session | Branch | Task and scope | Files or components | Depends on | Possible conflicts | Status | Last update |
|---|---|---|---|---|---|---|---|---|
| BP-PILOT-S1 | Claude Code (step 1 session) | `pilot-baseline`, `pilot-1-1-emulators`, `pilot-1-2-bundle`, `pilot-1-3-domain`, `pilot-1-4-sample-data`, `pilot-1-5-checks` | Handover baseline and step 1 (tasks 1.1 to 1.5), with review fixes | `src/domain`, `src/services/firebase.js`, old checkout screens, `functions/`, `firebase.json`, rules, `scripts/`, `tests/rules` | — | Every later step builds on it | PRs #1 to #6 open, review fixes pushed, review comments posted; waiting for the owner to merge in order | 23 Dec 2026 |
| BP-QG | Claude Code | `pilot-1-6-quality` | Code review and quality gate skills; the PR gate needs both | `.claude/`, `scripts/quality.mjs`, `quality.config.json`, `tests/tools`, `checks.yml`, `package.json` | BP-PILOT-S1 | `.claude/hooks/pr-gate.mjs` and `scripts/check.mjs` are shared tools | PR #7 open, into `pilot-1-5-checks` | 23 Dec 2026 |
| BP-DOCS | Claude Code | `pilot-docs` | Project documentation: AGENTS.md, docs/*.md, coordination files | `AGENTS.md`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/` | BP-QG (documents its tools) | Any branch that edits `docs/` or `README.md` | Pull request open, into `pilot-1-6-quality` | 26 Dec 2026 |
| BP-DEBT-BUILD | Claude Code | `pilot-build-fix` | Clear the warnings that fail Vercel's strict build (issue #13) | 11 old-screen files, `scripts/check.mjs`, `scripts/deploy.sh` | BP-DOCS (stacked on it) | `MenuManager.jsx`, `AdminView.jsx` and the checkout screens also change in BP-PILOT-S1 | Done locally, not pushed | 26 Dec 2026 |

Next planned (not started): step 2, issues #8 to #12 (**BP-PILOT-2.1** to **2.5**, [handover, step 2](../10-delivery/handover.md)). 2.1 comes first.

## Outside this repo

Other projects on this computer (for example `locusplane`) ran Firebase emulators on the same default ports on 22 December 2026. They are not BitePilot work. Do not stop their processes.
