# Active work

A **snapshot** of engineering work, carried with the branches. It is not live shared state: a branch only sees what was committed to it, so work on other branches, worktrees or computers may be missing here.

**Where to look first:** GitHub, which every session can see.

- **Pull requests:** `gh pr list --state open`. Every pull request is a work item.
- **Issues:** recommended for registering work before a pull request exists, but none are in use yet. The repo is public, so the owner decides before any are created (AGENTS.md, rule 9).

**To register work:** pick a WORK-ID (`BP-<area>-<name>`), add a row below on your branch, and once you have a pull request, put the WORK-ID in its title or description. Update the row when the status changes. Remove it once the work is merged and recorded in [WORK-LOG.md](WORK-LOG.md).

Last updated: 22 December 2026, by a Claude Code session on `pilot-docs`.

| Work ID | Agent or session | Branch | Task and scope | Files or components | Depends on | Possible conflicts | Status | Last update |
|---|---|---|---|---|---|---|---|---|
| BP-PILOT-S1 | Claude Code (step 1 session) | `pilot-baseline`, `pilot-1-1-emulators`, `pilot-1-2-bundle`, `pilot-1-3-domain`, `pilot-1-4-sample-data`, `pilot-1-5-checks` | Handover baseline and step 1 (tasks 1.1 to 1.5), with review fixes | `src/domain`, `src/services/firebase.js`, old checkout screens, `functions/`, `firebase.json`, rules, `scripts/`, `tests/rules` | — | Every later step builds on it | PRs #1 to #6 open; review fixes committed locally, **not pushed** | 22 Dec 2026 |
| BP-QG | Claude Code | `pilot-1-6-quality` | Code review and quality gate skills; the PR gate needs both | `.claude/`, `scripts/quality.mjs`, `quality.config.json`, `tests/tools`, `checks.yml`, `package.json` | BP-PILOT-S1 | `.claude/hooks/pr-gate.mjs` and `scripts/check.mjs` are shared tools | Done locally, **not pushed**, no PR yet | 22 Dec 2026 |
| BP-DOCS | Claude Code | `pilot-docs` | Project documentation: AGENTS.md, docs/*.md, coordination files | `AGENTS.md`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `docs/` | BP-QG (documents its tools) | Any branch that edits `docs/` or `README.md` | Done locally, **not pushed**, no PR yet | 22 Dec 2026 |

Next planned (not started): **BP-PILOT-2.1**, `POST /orders` ([handover, step 2](../10-delivery/handover.md)).

## Outside this repo

Other projects on this computer (for example `locusplane`) ran Firebase emulators on the same default ports on 22 December 2026. They are not BitePilot work. Do not stop their processes.
