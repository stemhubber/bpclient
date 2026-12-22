// One command for local work: `npm run dev`.
// Installs what is missing, then starts the Firebase emulators and the app
// together. Everything uses the project ID "demo-bitepilot", which can only
// reach the emulators, so no Google sign-in is needed and nothing live is
// touched (docs/10-delivery/handover.md, rule 1).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ID = "demo-bitepilot";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(command, cwd = root) {
  const result = spawnSync(command, { cwd, stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!existsSync(join(root, "node_modules"))) {
  console.log("Installing the app's packages (first run only)...");
  run("npm ci --no-fund --no-audit");
}
if (!existsSync(join(root, "functions", "node_modules"))) {
  console.log("Installing the functions' packages (first run only)...");
  run("npm ci --no-fund --no-audit", join(root, "functions"));
}

// The app runs inside the emulator session and stops it on exit (Ctrl+C).
run(
  `npx firebase emulators:exec --project ${PROJECT_ID} --only auth,firestore,functions,storage --ui "npm start"`
);
