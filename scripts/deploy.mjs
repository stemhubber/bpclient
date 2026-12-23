// `npm run deploy -- --project <id> [--live]` runs scripts/deploy.sh with
// Git Bash on Windows (cmd and PowerShell have no bash) or bash elsewhere.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "deploy.sh");
let bash = "bash";
if (process.platform === "win32") {
  const candidates = [
    join(process.env.ProgramFiles || "C:\\Program Files", "Git", "bin", "bash.exe"),
    process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, "Programs", "Git", "bin", "bash.exe") : null,
  ];
  bash = candidates.find((path) => path && existsSync(path));
  if (!bash) {
    console.error("Git Bash was not found. Install Git for Windows, or run: bash scripts/deploy.sh ...");
    process.exit(1);
  }
}
const run = spawnSync(bash, [script, ...process.argv.slice(2)], { stdio: "inherit" });
process.exit(run.status ?? 1);
