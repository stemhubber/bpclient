// Runs inside the emulator session started by `npm run dev`: loads the
// sample data, then starts the app. If loading fails, it says so and starts
// the app anyway, so a slow first start does not stop everything.
import { spawnSync } from "node:child_process";

const reset = spawnSync("node functions/scripts/reset.js", { stdio: "inherit", shell: true });
if (reset.status !== 0) {
  console.warn("\nWARNING: the sample data did not load. The app starts anyway; run npm run reset once the emulators are up.\n");
}
const app = spawnSync("npm start", { stdio: "inherit", shell: true });
process.exit(app.signal ? 0 : app.status ?? 0);
