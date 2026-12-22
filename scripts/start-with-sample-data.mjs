// Runs inside the emulator session started by `npm run dev`: loads the
// sample data, then starts the app. If loading fails, it says so and starts
// the app anyway, so a slow first start does not stop everything.
import { spawnSync } from "node:child_process";

// eslint-disable-next-line sonarjs/no-os-command-from-path -- reviewed: fixed commands on the developer's own computer; no outside input reaches them.
const reset = spawnSync("node functions/scripts/reset.js", { stdio: "inherit", shell: true });
if (reset.status !== 0) {
  console.warn("\nWARNING: the sample data did not load. The app starts anyway; run npm run reset once the emulators are up.\n");
}
// eslint-disable-next-line sonarjs/no-os-command-from-path -- reviewed: as above.
const app = spawnSync("npm start", { stdio: "inherit", shell: true });
// Ctrl+C stops the app on purpose. An app that could not start is a failure.
if (app.error) console.error(`The app could not start: ${app.error.message}`);
process.exit(app.signal ? 0 : app.status ?? 1);
