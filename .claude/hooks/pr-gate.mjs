// Blocks pull request creation from Claude until the pre-pr-review skill has
// recorded a pass for the exact commit. The record lives inside .git, so it is
// never committed and each worktree has its own.
//
//   node .claude/hooks/pr-gate.mjs            hook mode, reads the tool call on stdin
//   node .claude/hooks/pr-gate.mjs record --base <branch> --summary "<text>"
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const recordPath = (cwd) => resolve(cwd, git(cwd, "rev-parse", "--git-dir"), "pre-pr-review.json");

// Only at the start of a command, so text that mentions the command is fine.
const START = String.raw`(?:^|[;&|(\n]|\bthen\b|\bdo\b)\s*(?:&\s*)?(?:\w+=\S*\s+)*`;
const GH = String.raw`(?:"(?:[^"\n]*[\\/])?gh(?:\.exe)?"|'(?:[^'\n]*[\\/])?gh(?:\.exe)?'|(?:[^\s"';&|]*[\\/])?gh(?:\.exe)?)\s+`;
const CREATE_PR = new RegExp(START + GH + String.raw`(?:-\S+\s+\S+\s+)*pr\s+(?:create|new)\b`, "i");
const CREATE_VIA_API = new RegExp(START + GH + String.raw`api\b[^\n;&|]*\/pulls(?=["'\s]|$)[^\n;&|]*`, "i");
const API_WRITES = /(?:^|\s)(?:-f|-F|--field|--raw-field|--input)\b|(?:-X|--method)[\s=]*["']?POST/;
const MOVES_HEAD = /\bgit\s+(?:-\S+\s+\S+\s+)*(?:commit|merge|rebase|cherry-pick|revert|reset|checkout|switch|pull|am)\b/i;

function createsPr(tool, command) {
  if (/create_pull_request/i.test(tool)) return true;
  if (CREATE_PR.test(command)) return !/\s--help\b/.test(command);
  const api = command.match(CREATE_VIA_API);
  return Boolean(api && API_WRITES.test(api[0]));
}

function reasonToBlock(cwd, command) {
  if (MOVES_HEAD.test(command)) {
    return "This command changes the commit and creates the pull request together. Commit first, review that commit, then create the pull request on its own.";
  }
  const head = command.match(/(?:--head|-H)[\s=]+["']?(?:[\w.-]+:)?([\w./-]+)/);
  let commit;
  try {
    commit = git(cwd, "rev-parse", "--verify", `${head ? head[1] : "HEAD"}^{commit}`);
  } catch {
    return `Could not find the commit for ${head ? head[1] : "HEAD"} in ${cwd}.`;
  }
  let record;
  try {
    record = JSON.parse(readFileSync(recordPath(cwd), "utf8"));
  } catch {
    return "No pre-PR review is recorded.";
  }
  if (record.commit !== commit) {
    return `The recorded review is for ${String(record.commit).slice(0, 8)}, but the pull request would use ${commit.slice(0, 8)}.`;
  }
  return null;
}

function hook() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const command = String(input.tool_input?.command || "");
  if (!createsPr(String(input.tool_name || ""), command)) return;
  const reason = reasonToBlock(input.cwd || process.cwd(), command);
  if (!reason) return;
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `${reason} Run the pre-pr-review skill, then try again.`,
      },
    })
  );
}

function record(args) {
  const value = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? String(args[i + 1] || "").trim() : "";
  };
  const fail = (message) => {
    console.error(message);
    process.exit(1);
  };
  const cwd = process.cwd();
  const base = value("--base");
  const summary = value("--summary");
  if (!base || summary.length < 20) fail("Give --base <branch> and a --summary of the checks and findings.");
  if (git(cwd, "status", "--porcelain", "--untracked-files=no")) fail("Tracked files have uncommitted changes. Commit them and review that commit.");
  let mergeBase;
  try {
    mergeBase = git(cwd, "merge-base", base, "HEAD");
  } catch {
    fail(`Base branch "${base}" was not found.`);
  }
  const commit = git(cwd, "rev-parse", "HEAD");
  if (mergeBase === commit) fail(`Nothing to review: HEAD has no commits beyond ${base}.`);
  writeFileSync(recordPath(cwd), JSON.stringify({ commit, base, summary, at: new Date().toISOString() }, null, 2));
  console.log(`Review recorded for ${commit.slice(0, 8)} against ${base}.`);
}

if (process.argv[2] === "record") record(process.argv.slice(3));
else hook();
