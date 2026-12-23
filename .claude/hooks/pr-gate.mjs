// Blocks pull request creation from Claude until three passes are recorded
// for the exact commit, against the same base branch:
//   1. the bitepilot-code-review skill   (.git/code-review.json)
//   2. the bitepilot-quality-gate skill  (.git/quality-gate.json, written by scripts/quality.mjs)
//   3. the pre-pr-review skill           (.git/pre-pr-review.json)
// The records live inside .git, so they are never committed and each worktree
// has its own.
//
//   node .claude/hooks/pr-gate.mjs                hook mode, reads the tool call on stdin
//   node .claude/hooks/pr-gate.mjs record-code-review --base <branch> --summary "<text>"
//   node .claude/hooks/pr-gate.mjs record --base <branch> --summary "<text>"
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// eslint-disable-next-line sonarjs/no-os-command-from-path -- reviewed: git is found on the developer's own PATH, like every other git command they run.
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
const recordPath = (cwd, name) => resolve(cwd, git(cwd, "rev-parse", "--git-dir"), `${name}.json`);

const RECORDS = [
  { name: "code-review", skill: "bitepilot-code-review" },
  { name: "quality-gate", skill: "bitepilot-quality-gate" },
  { name: "pre-pr-review", skill: "pre-pr-review" },
];

// Only at the start of a command, so text that mentions the command is fine.
// A launcher (env, command, exec, call, time) or variable settings may come
// first; the two never match the same text, so the pattern stays fast.
// eslint-disable-next-line sonarjs/super-linear-regex -- reviewed: each pattern takes under 50 ms on 20,000-character hostile commands (timed when this gate was extended).
const START = String.raw`(?:^|[;&|(\n]|\bthen\b|\bdo\b)\s*(?:&\s*)?(?:(?:env|command|exec|call|time)\s+|\w+=\S*\s+)*`;
// eslint-disable-next-line sonarjs/super-linear-regex -- reviewed: as above.
const GH = String.raw`(?<gh>"(?:[^"\n]*[\\/])?gh(?:\.exe)?"|'(?:[^'\n]*[\\/])?gh(?:\.exe)?'|(?:[^\s"';&|]*[\\/])?gh(?:\.exe)?)\s+`;
// gh's own flags may come first, as `-R owner/repo` or `-R=owner/repo`. Each
// part can match only one way (a value never starts with "-"), so a long run
// of flags cannot make the match slow enough to time the hook out.
// eslint-disable-next-line sonarjs/super-linear-regex -- reviewed: unambiguous, and timed at under 50 ms on 20,000-character hostile commands.
const CREATE_PR = new RegExp(START + GH + String.raw`(?:-{1,2}\w[\w-]*(?:=\S*|\s+[^\s-]\S*)?\s+)*pr\s+(?:create|new)\b`, "id");
// eslint-disable-next-line sonarjs/super-linear-regex -- reviewed: the whole hook, Node start-up included, took about 100 ms on 20,000-character hostile commands.
const CREATE_VIA_API = new RegExp(START + GH + String.raw`api\b[^\n;&|]*\/pulls(?=["'\s]|$)[^\n;&|]*`, "id");
const API_WRITES = /(?:^|\s)(?:-f|-F|--field|--raw-field|--input)\b|(?:-X|--method)[\s=]*["']?POST/;
const MOVES_HEAD = /\bgit\s+(?:-\S+\s+\S+\s+)*(?:commit|merge|rebase|cherry-pick|revert|reset|checkout|switch|pull|am)\b/i;

// The words of one shell command, honouring quotes, up to the first unquoted
// ; & | or line break. Quoted text such as a title stays one word, so flags
// written inside it are never read as flags.
function commandWords(text) {
  const words = [];
  let word = null;
  let quote = "";
  for (const ch of text) {
    if (quote) {
      if (ch === quote) quote = "";
      else word += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      word ??= "";
    } else if (/[;&|\n]/.test(ch)) {
      break;
    } else if (/\s/.test(ch)) {
      if (word !== null) words.push(word);
      word = null;
    } else {
      word = (word ?? "") + ch;
    }
  }
  if (word !== null) words.push(word);
  return words;
}

// The command that creates the pull request, as words from gh onwards, and
// whether it goes through gh api. Null when the command creates none.
function prCommand(command) {
  for (const [pattern, api] of [[CREATE_PR, false], [CREATE_VIA_API, true]]) {
    const match = pattern.exec(command);
    if (match) return { api, words: commandWords(command.slice(match.indices.groups.gh[0])) };
  }
  return null;
}

function createsPr(tool, pr) {
  if (/create_pull_request/i.test(tool)) return true;
  if (!pr) return false;
  if (pr.api) return API_WRITES.test(pr.words.join(" "));
  return !pr.words.includes("--help");
}

function readRecord(cwd, name) {
  try {
    return JSON.parse(readFileSync(recordPath(cwd, name), "utf8"));
  } catch {
    return null;
  }
}

// Why a record does not cover this commit and base, or null when it does.
function recordProblem(cwd, { name, skill }, commit, base) {
  const record = readRecord(cwd, name);
  if (!record) return `No ${skill} pass is recorded.`;
  if (record.commit !== commit) {
    return `The ${skill} pass is for ${String(record.commit).slice(0, 8)}, but the pull request would use ${commit.slice(0, 8)}.`;
  }
  if (record.base !== base) return `The ${skill} pass was against ${record.base}, but the pull request targets ${base}.`;
  if (record.status && record.status !== "passed") return `The ${skill} did not pass.`;
  return null;
}

// A branch name without an owner: prefix or refs/heads/, so every way of
// writing main is caught.
const branchName = (name) => String(name).trim().replace(/^[\w.-]+:/, "").replace(/^refs\/heads\//, "");

// Every value given for a flag: `--base x`, `--base=x`, `-B x` or `-Bx`.
function flagValues(words, long, short) {
  const values = [];
  words.forEach((word, i) => {
    if (word === long || word === short) values.push(words[i + 1] ?? "");
    else if (word.startsWith(`${long}=`)) values.push(word.slice(long.length + 1));
    else if (word.startsWith(short) && !word.startsWith("--")) values.push(word.slice(short.length).replace(/^=/, ""));
  });
  return values;
}

// The API's fields: `-f base=x`, `--field=base=x` or `-fbase=x`.
function fieldValues(words, name) {
  const field = new RegExp(String.raw`^(?:-[fF]|--(?:raw-)?field=)?${name}=(.*)$`);
  return words.map((word) => field.exec(word)?.[1]).filter((value) => value !== undefined);
}

// The branches the pull request would use, from gh's flags, the API's fields
// or the GitHub tool's input. In `gh api`, -H is a header, not the head.
function branchesOf(pr, toolInput) {
  const words = pr?.words || [];
  const read = (name, short) => [toolInput[name], ...(pr?.api ? fieldValues(words, name) : flagValues(words, `--${name}`, short))];
  const distinct = (values) => [...new Set(values.filter((value) => value !== undefined && value !== null).map(branchName).filter(Boolean))];
  return { heads: distinct(read("head", "-H")), bases: distinct(read("base", "-B")) };
}

function reasonToBlock(cwd, command, pr, toolInput) {
  if (MOVES_HEAD.test(command)) {
    return "This command changes the commit and creates the pull request together. Commit first, review that commit, then create the pull request on its own.";
  }
  const { heads, bases } = branchesOf(pr, toolInput);
  if (bases.length > 1) return `The command names more than one base branch (${bases.join(", ")}). Give one.`;
  if (heads.length > 1) return `The command names more than one head branch (${heads.join(", ")}). Give one.`;
  const [base = ""] = bases;
  const [head = "HEAD"] = heads;
  if (!base) return "Give the base branch (--base): without it, GitHub uses the default branch, main.";
  if (base === "main") return "Pull requests go into pilot, never main (handover, rule 2).";
  let commit;
  try {
    commit = git(cwd, "rev-parse", "--verify", `${head}^{commit}`);
  } catch {
    return `Could not find the commit for ${head} in ${cwd}.`;
  }
  const problems = RECORDS.map((record) => recordProblem(cwd, record, commit, base)).filter(Boolean);
  return problems.length ? problems.join(" ") : null;
}

function hook() {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const toolInput = input.tool_input || {};
  const command = String(toolInput.command || "");
  const pr = prCommand(command);
  if (!createsPr(String(input.tool_name || ""), pr)) return;
  const reason = reasonToBlock(input.cwd || process.cwd(), command, pr, toolInput);
  if (!reason) return;
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `${reason} Run the pre-pr-review skill (it runs bitepilot-code-review and bitepilot-quality-gate), then try again.`,
      },
    })
  );
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

// The checks every record shares: a clean commit with work beyond <base>.
function recordable(cwd, args) {
  const value = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? String(args[i + 1] || "").trim() : "";
  };
  const base = value("--base");
  const summary = value("--summary");
  if (!base || summary.length < 20) fail("Give --base <branch> and a --summary of the checks and findings.");
  if (branchName(base) === "main") fail("Pull requests go into pilot, never main (handover, rule 2).");
  if (git(cwd, "status", "--porcelain", "--untracked-files=no")) fail("Tracked files have uncommitted changes. Commit them and review that commit.");
  let mergeBase;
  try {
    mergeBase = git(cwd, "merge-base", base, "HEAD");
  } catch {
    fail(`Base branch "${base}" was not found.`);
  }
  const commit = git(cwd, "rev-parse", "HEAD");
  if (mergeBase === commit) fail(`Nothing to review: HEAD has no commits beyond ${base}.`);
  return { commit, base, summary };
}

function save(cwd, name, record) {
  writeFileSync(recordPath(cwd, name), JSON.stringify({ ...record, at: new Date().toISOString() }, null, 2));
  console.log(`${name} recorded for ${record.commit.slice(0, 8)} against ${record.base}.`);
}

function recordCodeReview(args) {
  const cwd = process.cwd();
  save(cwd, "code-review", recordable(cwd, args));
}

// The last step of pre-pr-review: only after the other two passes are recorded.
function recordPrePr(args) {
  const cwd = process.cwd();
  const record = recordable(cwd, args);
  const problems = RECORDS.slice(0, 2)
    .map((needed) => recordProblem(cwd, needed, record.commit, record.base))
    .filter(Boolean);
  if (problems.length) fail(problems.join("\n"));
  save(cwd, "pre-pr-review", record);
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === "record") recordPrePr(rest);
else if (mode === "record-code-review") recordCodeReview(rest);
else if (mode) fail(`Unknown command: ${mode}`);
else hook();
