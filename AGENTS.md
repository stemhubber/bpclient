# AGENTS.md: how to work on BitePilot

The operating manual for AI coding agents (Claude, Codex and others) and for people new to the repo. Keep it short. Detail lives in the files it links to.

BitePilot is an online ordering app for small South African food shops. Two systems live in this repo side by side:

- **The old app:** React screens that read and write the live Firebase project `order-sys-ba469` straight from the browser. Vercel publishes it from `main`.
- **The pilot:** a server-checked rebuild, in progress on the `pilot` branch stack, run only against local emulators.

Start with [README.md](README.md), then [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Hard rules

These come from [the handover, section 3](docs/10-delivery/handover.md) and bind every agent:

1. **Never touch live systems.** Never deploy to, change rules in or write data to `order-sys-ba469` or any real project. Use the emulators with a `demo-` project ID.
2. **Never merge to or push `main`.** Vercel publishes `main` to the live site by itself. Pull requests go into `pilot` (or the branch below in a stack), and the owner merges.
3. **Run the [pre-PR review](.claude/skills/pre-pr-review/SKILL.md) before every pull request.** It runs `npm run check`, the [code review](.claude/skills/bitepilot-code-review/SKILL.md) and the [quality gate](.claude/skills/bitepilot-quality-gate/SKILL.md). [.claude/hooks/pr-gate.mjs](.claude/hooks/pr-gate.mjs) blocks pull request creation from Claude Code until all three are recorded for the exact commit. Other agents: run the same steps by hand.
4. **Only the server writes.** New screens never write to the database. Old screens keep their direct writes until step 8.
5. **No real people's details** in code, tests, sample data, screenshots or logs. Use the made-up shops in [functions/scripts/sample-data.js](functions/scripts/sample-data.js).
6. **Never open, copy or quote `backend/.env` or any `.env` file.** `backend/` is old, ignored by Git, and will be removed.
7. **Keep the old screens working** until the switch in step 8.
8. **No claims of legal compliance.**
9. **Ask the owner before** anything that costs money, creates an account, goes public (this GitHub repo is public: pushing, issues and comments are visible to anyone), or deletes something you did not create.
10. **`testerMode` in `src/views/businessManager/MenuManager.jsx`** is set by the owner. Ask before changing it.

The owner prefers one complete proposal with sensible defaults over many small questions, in plain words. Say clearly what was not tested.

## Before you change anything

1. Find out where you are: `git branch --show-current`, `git status`, `git worktree list`.
2. Read [docs/coordination/ACTIVE-WORK.md](docs/coordination/ACTIVE-WORK.md) and the open pull requests and issues (`gh pr list`, `gh issue list`). Another agent's work may not be visible on your branch.
3. Read the latest entry in [docs/coordination/WORK-LOG.md](docs/coordination/WORK-LOG.md) for the area you are touching.
4. Read the parts of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/CONVENTIONS.md](docs/CONVENTIONS.md), [docs/DECISIONS.md](docs/DECISIONS.md) and [docs/LEARNINGS.md](docs/LEARNINGS.md) that cover it. For pilot work, read the task in [the handover](docs/10-delivery/handover.md) and the matching sections of [the pilot architecture](docs/03-architecture/pilot-architecture.md).
5. Read the code you will change, and its tests, before writing anything. Search for an existing function before adding one (`git grep`).
6. Write down which files, collections, API routes and shared modules (`src/domain`, `functions/`) you will touch, and check them against the active work.
7. Register substantial work: a WORK-ID and a row in ACTIVE-WORK.md (see "Working alongside other agents" below).

## While you work

- Extend what exists. Do not rewrite working code, or add a second way of doing something that already has one.
- Follow the patterns in [docs/CONVENTIONS.md](docs/CONVENTIONS.md): order rules in `src/domain`, money in whole cents, Johannesburg dates, and the error form `{ code, message, details }`.
- Never change business rules silently, such as prices, steps, who may do what, or removal dates. If a rule seems wrong, say so and ask.
- Add a dependency only when it is needed, maintained and not a duplicate. Say why in the pull request.
- Keep old links (`/store/{id}`, `/menu/{id}`) and old data working unless the owner agrees otherwise.
- Prefer correctness, security and maintainability over speed.

## When you are done

1. Run the checks ([docs/TESTING.md](docs/TESTING.md)): `npm run check`, and `npm run quality -- --base <branch>`. Never skip, delete or loosen a test, rule or threshold to get a pass. Report failures as they are.
2. Review your own diff for regressions, and for anything a test does not cover.
3. Update the docs that your change makes wrong (see the policy below).
4. Leave a handover entry in [docs/coordination/WORK-LOG.md](docs/coordination/WORK-LOG.md), and update your row in ACTIVE-WORK.md. For pilot tasks, also update the table in [the handover, section 9](docs/10-delivery/handover.md).
5. Commit with a message that says what changed and why. End it with the attribution your tool requires.

## Keeping the docs true

Documentation is part of done. It describes the code as it is now, not as it was or will be.

| When you... | Review or update |
|---|---|
| Change how parts fit together, add a collection, route, service or integration | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Make a choice someone could reasonably have made differently | [docs/DECISIONS.md](docs/DECISIONS.md), or an ADR in [docs/decisions/](docs/decisions/) for a big one |
| Learn something non-obvious that cost time to find | [docs/LEARNINGS.md](docs/LEARNINGS.md): reusable and verified only, not a diary |
| Find or fix a confirmed bug or limitation | [docs/KNOWN-ISSUES.md](docs/KNOWN-ISSUES.md) |
| Change a command, test or check | [README.md](README.md), [docs/TESTING.md](docs/TESTING.md) |
| Ship a meaningful change | [CHANGELOG.md](CHANGELOG.md), under "Unreleased" |
| Change agreed priorities (only with the owner) | [docs/ROADMAP.md](docs/ROADMAP.md) |

Never edit documentation just to make a task look finished. Mark anything you could not verify as **unknown** or **needs checking**.

## When you are unsure

- Check the code and the docs first. Facts beat memory, including notes from earlier sessions.
- If the answer changes what you build, and only the owner can know it, ask one complete question, with your recommended default.
- If you go ahead on an assumption, write it down in the pull request and the work log.
- Never guess at live systems (Firebase rules, Vercel settings, the Render server). Mark them unknown.

## Security

- The Firebase web `apiKey` in [src/services/firebase.js](src/services/firebase.js) is not a secret. Everything else that looks like a key is.
- Personal details (names, phone numbers, addresses, notes) never go on orders or tracking records, in logs, in web addresses or in error messages ([pilot architecture, section 4](docs/03-architecture/pilot-architecture.md)).
- Every server request checks the person's role in that shop. One shop can never see another's data.
- The old admin check ([src/auth/AdminAuthWrapper.jsx](src/auth/AdminAuthWrapper.jsx)) is not security. Never copy it into new code.

## Working alongside other agents

Several agents may work at once, in other conversations, branches or worktrees. A branch only shows what has been committed to it. Never assume you can see another session's work.

- **Where work is registered:** GitHub pull requests, and GitHub Issues for work that has no pull request yet, titled with its WORK-ID. Both are public: write nothing private there. [docs/coordination/ACTIVE-WORK.md](docs/coordination/ACTIVE-WORK.md) is a snapshot that travels with branches, not live shared state.
- **WORK-ID:** `BP-<area>-<short-name>`, for example `BP-PILOT-2.1` for a handover task, or `BP-DOCS` for documentation.
- **Before you change shared code** (`src/domain`, `functions/src`, rules, `firebase.json`, the docs in `docs/coordination/`), check the active work and [docs/coordination/CONFLICTS.md](docs/coordination/CONFLICTS.md).
- **Never overwrite or revert another agent's commits or files.** Never stop processes you did not start. Other projects on this computer have run Firebase emulators on the same ports.
- **Before integrating,** follow [docs/coordination/INTEGRATION.md](docs/coordination/INTEGRATION.md). Passing tests on two branches does not make them compatible.
- **Resolving a conflict:** understand both sides first. A conflict about architecture goes to the owner, recorded in CONFLICTS.md.
