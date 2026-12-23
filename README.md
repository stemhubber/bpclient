# BitePilot

Ordering app for small South African food shops. The plan is in [docs/03-architecture/pilot-architecture.md](docs/03-architecture/pilot-architecture.md), and where the build stands is in [docs/10-delivery/handover.md](docs/10-delivery/handover.md).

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

---

# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
