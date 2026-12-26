# BitePilot

Online ordering for small South African food shops. Customers order from a shop's menu on their phone, to collect or have delivered. The kitchen moves each order through its steps, and the owner manages the menu and sees the day's orders.

The repo holds two things at once (details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)):

- **The old app:** live, published by Vercel from `main`. React screens that read and write the Firebase project `order-sys-ba469` from the browser.
- **The pilot:** a rebuild where only the server writes, on the `pilot` branch stack. It runs against local emulators only. The plan is in [docs/03-architecture/pilot-architecture.md](docs/03-architecture/pilot-architecture.md), and progress in [docs/10-delivery/handover.md](docs/10-delivery/handover.md).

**Changing the code?** Read [AGENTS.md](AGENTS.md) first. It has the rules (never touch the live project, never push `main`) and the workflow, and applies to people and AI agents alike.

## Technology

| Part | What |
|---|---|
| App | React 19, Create React App (`react-scripts` 5), `react-router-dom` 7, Firebase web SDK 11 |
| Shared order rules | Plain JavaScript in `src/domain/`, used by the app and the server |
| Server | Firebase functions in `functions/`: Node 22, region `africa-south1`, bundled with esbuild |
| Data | Firestore and Storage: the live project for the old app, emulators (`demo-bitepilot`) for the pilot |
| Checks | Jest, `node:test`, Firebase emulators, a SonarQube-style quality gate (`eslint-plugin-sonarjs`), GitHub Actions |

## Run it on your computer

Needs Node 22 and Java 21 (for the Firebase emulators). No Google sign-in.

```bash
npm run dev
```

This installs what is missing, starts the Firebase emulators and opens the app at http://localhost:3000. The emulator screen is at http://127.0.0.1:4000. Press Ctrl+C to stop both.

Local runs use the project ID `demo-bitepilot`, which can only reach the emulators. `npm start` on its own also points at the emulators. Only a production build, or `REACT_APP_FIREBASE_TARGET=live`, uses the live project.

**The old screens show nothing locally.** The emulators refuse every read and write from a browser until the reading rules arrive in task 2.4, and the old screens expect the old data. New screens are built against the emulators from step 3.

| Command | Does |
|---|---|
| `npm run dev` | Emulators and app together |
| `npm test` | App tests |
| `npm run test:functions` | Builds the server functions, then tests the built copy |
| `npm run reset` | Clears the database and staff accounts in the running emulators, then loads the sample data again. Uploaded files are kept |
| `npm run check` | Every check, the same as on pull requests: app tests, function tests, the PR gate's tests, build (into a temporary folder) and rules tests in the emulators. Lists each result at the end |
| `npm run quality -- --base <branch>` | The quality gate on what this branch changed since `<branch>`, like SonarQube's default gate: no new bugs or vulnerabilities, every security hotspot reviewed, maintainability A, at least 80% coverage and at most 3% duplication on new code. Settings in `quality.config.json`. Runs the tests with coverage, so it takes about a minute |
| `npm run deploy -- --project <id>` | Runs `scripts/deploy.sh` (with Git Bash on Windows). Not used yet: it needs the new Firebase project (step 6). Refuses the old project, nicknames, `.env` files and uncommitted changes. Preview address by default; `--live` for a real release |

### Sample data

Every `npm run dev` starts with the same made-up data, from `functions/scripts/sample-data.js`. `npm run reset` loads it again while the emulators run, and prints a fingerprint that is the same every time.

- **Sample Grill** (`sample-grill`): collect and delivery, three areas (one paused), open late on Friday and Saturday. Orders in every step, plus a changed order, a paid order and one the driver could not deliver.
- **Sample Bakery** (`sample-bakery`): collect only, mornings. Orders in every collect step.
- **Staff** in both shops: owner, manager, kitchen and driver, signed in as for example `owner@sample-grill.example`. The emulator screen at http://127.0.0.1:4000 lists them. `removed@sample-grill.example` was removed from the grill, and the grill's owner also works in the bakery's kitchen.

All names, phone numbers (`+2700...`), emails (`.example`) and addresses are invented. The reset refuses to run against anything but the emulators on this computer with a `demo-` project.

The server functions are written in `functions/src` and bundled with esbuild into `functions/lib/index.js`, together with the shared order rules from `src/domain`. The app and the server therefore run the same rules. `npm run dev` rebuilds the bundle on every change, and the price cases in `src/domain/price-cases.json` are tested on both sides.

## Deployment

- **Old app:** Vercel publishes every commit on `main` to the live site. **Never push or merge to `main`.**
- **Demo pages:** GitHub Pages publishes `docs/demo/` from `main` ([workflow](.github/workflows/deploy-bitepilot-demo.yml)).
- **Pilot:** `npm run deploy` ([scripts/deploy.sh](scripts/deploy.sh)) is ready for the new Firebase project in step 6, and has never been run.

## Documentation

| Read | For |
|---|---|
| [AGENTS.md](AGENTS.md) | Rules and workflow for changing the code |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How it works today |
| [docs/CONVENTIONS.md](docs/CONVENTIONS.md), [docs/TESTING.md](docs/TESTING.md) | How to write and check code |
| [docs/DECISIONS.md](docs/DECISIONS.md), [docs/LEARNINGS.md](docs/LEARNINGS.md) | Why things are the way they are, and traps already found |
| [docs/KNOWN-ISSUES.md](docs/KNOWN-ISSUES.md), [docs/ROADMAP.md](docs/ROADMAP.md) | What is wrong, and what comes next |
| [docs/coordination/](docs/coordination/ACTIVE-WORK.md) | Who is working on what, handovers, integration |
| [CHANGELOG.md](CHANGELOG.md) | What changed |
| [docs/README.md](docs/README.md) | The full planning library (product, research, design, security, legal) |

The app was started with Create React App; its own commands are described in the [Create React App docs](https://create-react-app.dev/docs/getting-started/).
