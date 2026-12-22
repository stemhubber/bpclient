// One command for local work: `npm run dev`.
// Installs what is missing, then starts the Firebase emulators and the app
// together. Everything uses the project ID "demo-bitepilot", which can only
// reach the emulators, so no Google sign-in is needed and nothing live is
// touched (docs/10-delivery/handover.md, rule 1).
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ID = "demo-bitepilot";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(command, cwd = root, env = process.env) {
  const result = spawnSync(command, { cwd, stdio: "inherit", shell: true, env });
  // Ctrl+C stops the session on purpose: not a failure.
  if (result.signal) process.exit(0);
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// True when every package the folder lists is installed. Catches a
// node_modules from an older branch that lacks a newly added package.
function installed(folder) {
  const pkg = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  return names.every((name) => existsSync(join(folder, "node_modules", name, "package.json")));
}

for (const [label, folder] of [["app", root], ["functions", join(root, "functions")]]) {
  if (!installed(folder)) {
    console.log(`Installing the ${label}'s packages...`);
    run("npm ci --no-fund --no-audit", folder);
  }
}

// Build the functions once, then keep rebuilding them on every change while
// the emulators run. The emulators reload the function when lib/ changes.
const functionsDir = join(root, "functions");
run("node build.mjs", functionsDir);
// The watcher prints its own build errors in this terminal. This script waits
// on the emulator session below and cannot report anything until it ends.
const watcher = spawn(process.execPath, ["build.mjs", "--watch"], { cwd: functionsDir, stdio: "inherit" });
process.on("exit", () => watcher.kill());

// Sample data is loaded fresh, then the app runs inside the emulator session
// and stops it on exit (Ctrl+C). `npm run reset` reloads it at any time.
// The emulator normally allows 10 seconds to load the functions; this
// computer has been seen to need longer on a first start.
run(
  `npx --no-install firebase emulators:exec --project ${PROJECT_ID} --only auth,firestore,functions,storage --ui "node scripts/start-with-sample-data.mjs"`,
  root,
  { ...process.env, FUNCTIONS_DISCOVERY_TIMEOUT: process.env.FUNCTIONS_DISCOVERY_TIMEOUT || "60" }
);
// The session is over. Exit, or the watcher would keep this script running.
process.exit(0);
