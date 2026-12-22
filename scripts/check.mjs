// Every check, in one command: `npm run check`. The same command runs on pull
// requests (.github/workflows/checks.yml) and before a deploy
// (scripts/deploy.sh). GitHub's free minutes have run out before, so this
// local run is the one that counts (handover, task 1.5).
//
// Runs every check even when one fails, then lists the results.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const buildDir = mkdtempSync(join(tmpdir(), "bitepilot-check-build-"));

const checks = [
  ["App tests", "npx --no-install react-scripts test --watchAll=false", { CI: "true" }],
  ["Functions tests", "npm --prefix functions test", {}],
  // The PR gate's own tests, in throwaway repositories.
  ["Tool tests", "node --test tests/tools/*.test.mjs", {}],
  // Into a temporary folder, so build/ is never overwritten.
  ["Build", "npx --no-install react-scripts build", { CI: "false", BUILD_PATH: buildDir }],
  [
    "Rules tests (emulators)",
    'npx --no-install firebase emulators:exec --project demo-bitepilot --only auth,firestore,storage "npm --prefix functions run --silent reset && node --test tests/rules/*.test.mjs"',
    {},
  ],
];

const results = [];
for (const [name, command, env] of checks) {
  console.log(`\n=== ${name} ===\n`);
  const started = Date.now();
  const run = spawnSync(command, { cwd: root, stdio: "inherit", shell: true, env: { ...process.env, ...env } });
  results.push([name, run.status === 0, Math.round((Date.now() - started) / 1000)]);
}
rmSync(buildDir, { recursive: true, force: true });

console.log("\n=== Results ===");
for (const [name, ok, seconds] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${name} (${seconds} s)`);
process.exit(results.every(([, ok]) => ok) ? 0 : 1);
