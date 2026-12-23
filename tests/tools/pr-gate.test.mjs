// The PR gate (.claude/hooks/pr-gate.mjs), run the way Claude Code runs it:
// a separate process that reads the tool call on stdin. Each test uses a small
// throwaway repository, so this repo's own records are never touched.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const hook = join(dirname(fileURLToPath(import.meta.url)), "..", "..", ".claude", "hooks", "pr-gate.mjs");
const RECORDS = ["code-review", "quality-gate", "pre-pr-review"];
const PR = 'gh pr create --base base-branch --title "A title" --body "A body"';
let repo;
let head;

// eslint-disable-next-line sonarjs/no-os-command-from-path -- reviewed: a test of a developer tool, run on the developer's own PATH.
const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" }).trim();

function writeRecords(changes = {}) {
  for (const name of RECORDS) {
    const file = join(repo, ".git", `${name}.json`);
    rmSync(file, { force: true });
    if (changes[name] === null) continue;
    const status = name === "quality-gate" ? { status: "passed" } : {};
    writeFileSync(file, JSON.stringify({ commit: head, base: "base-branch", ...status, ...changes[name] }));
  }
}

// What the gate decides: "allow", or the reason it gives for refusing.
function decide(tool, input) {
  const run = spawnSync("node", [hook], { input: JSON.stringify({ tool_name: tool, tool_input: input, cwd: repo }), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecisionReason : "allow";
}

const record = (...args) => spawnSync("node", [hook, ...args], { cwd: repo, encoding: "utf8" });

before(() => {
  repo = mkdtempSync(join(tmpdir(), "bitepilot-pr-gate-"));
  git("init", "-q", "-b", "base-branch");
  git("config", "user.email", "test@example.invalid");
  git("config", "user.name", "Test");
  writeFileSync(join(repo, "a.txt"), "one\n");
  git("add", "a.txt");
  git("commit", "-qm", "base");
  git("switch", "-qc", "feature");
  writeFileSync(join(repo, "a.txt"), "two\n");
  git("commit", "-qam", "change");
  head = git("rev-parse", "HEAD");
});

after(() => rmSync(repo, { recursive: true, force: true }));

beforeEach(() => writeRecords());

test("allows a pull request when all three passes match the commit and base", () => {
  assert.equal(decide("Bash", { command: PR }), "allow");
  assert.equal(decide("PowerShell", { command: "gh pr create -B base-branch -t x -b y" }), "allow");
  assert.equal(decide("Bash", { command: "gh api repos/o/r/pulls -f base=base-branch -f head=feature" }), "allow");
  assert.equal(decide("mcp__github__create_pull_request", { base: "base-branch", head: "feature" }), "allow");
  // In gh api, -H is a header and head= names the branch.
  const api = 'gh api repos/o/r/pulls -H "Accept: application/vnd.github+json" -f head=feature -f base=base-branch';
  assert.equal(decide("Bash", { command: api }), "allow");
});

test("gh's own flags before 'pr create' do not get past the gate", () => {
  writeRecords({ "code-review": null });
  for (const command of ["gh -R o/r pr create --base base-branch", "gh -R=o/r pr create --base base-branch", "gh --repo=o/r pr create --base base-branch"]) {
    assert.match(decide("Bash", { command }), /No bitepilot-code-review pass/, command);
  }
});

test("refuses when any pass is missing, and names each one", () => {
  writeRecords({ "code-review": null, "quality-gate": null, "pre-pr-review": null });
  const reason = decide("Bash", { command: PR });
  for (const skill of ["bitepilot-code-review", "bitepilot-quality-gate", "pre-pr-review"]) assert.match(reason, new RegExp(`No ${skill} pass`));
  for (const name of RECORDS) {
    writeRecords({ [name]: null });
    assert.notEqual(decide("Bash", { command: PR }), "allow", `${name} missing`);
  }
});

test("refuses a failed quality gate", () => {
  writeRecords({ "quality-gate": { status: "failed" } });
  assert.match(decide("Bash", { command: PR }), /bitepilot-quality-gate did not pass/);
});

test("refuses passes recorded for another commit or another base", () => {
  writeRecords({ "pre-pr-review": { commit: "0123456789abcdef" } });
  assert.match(decide("Bash", { command: PR }), /is for 01234567/);
  writeRecords();
  assert.match(decide("Bash", { command: "gh pr create --base pilot --title x" }), /targets pilot/);
});

test("refuses a pull request with no base, or into main", () => {
  assert.match(decide("Bash", { command: 'gh pr create --title "x"' }), /Give the base branch/);
  assert.match(decide("mcp__github__create_pull_request", { head: "feature" }), /Give the base branch/);
  assert.match(decide("Bash", { command: "gh pr create --base main --title x" }), /never main/);
  assert.match(decide("Bash", { command: "gh api repos/o/r/pulls -f base=main -f head=x" }), /never main/);
});

test("reads the branches only from the command's own flags, not from quoted text", () => {
  assert.match(decide("Bash", { command: 'gh pr create --title "Retarget -B base-branch" --base main' }), /never main/);
  assert.equal(decide("Bash", { command: 'gh pr create --title "Plan-B rollout" --base base-branch' }), "allow");
  assert.equal(decide("Bash", { command: 'gh pr create --title "Plan -H draft" --base base-branch' }), "allow");
  assert.equal(decide("Bash", { command: "gh pr create --base=base-branch --head=feature" }), "allow");
  assert.equal(decide("Bash", { command: "gh pr create -Bbase-branch -t x" }), "allow");
  assert.match(decide("Bash", { command: "gh pr create --base base-branch --base main" }), /more than one base/);
});

test("refuses other spellings of main, and will not record against main", () => {
  for (const base of ["refs/heads/main", "o:main"]) {
    assert.match(decide("Bash", { command: `gh pr create --base ${base}` }), /never main/, base);
    assert.match(decide("mcp__github__create_pull_request", { base, head: "feature" }), /never main/, base);
  }
  git("branch", "main", "base-branch");
  try {
    const run = record("record-code-review", "--base", "refs/heads/main", "--summary", "Checks run, findings fixed, none left.");
    assert.equal(run.status, 1);
    assert.match(run.stderr, /never main/);
  } finally {
    git("branch", "-D", "main");
  }
});

test("launchers and stray --help text do not get past the gate", () => {
  for (const command of ["env gh pr create --base main", "command gh pr create --base main", "gh pr create --base main --body \"see --help\"", "gh pr create --base main; echo --help"]) {
    assert.match(decide("Bash", { command }), /never main/, command);
  }
});

test("refuses committing and creating the pull request in one command", () => {
  assert.match(decide("Bash", { command: `git commit -qam x && ${PR}` }), /Commit first/);
});

test("lets other commands through", () => {
  writeRecords({ "code-review": null });
  assert.equal(decide("Bash", { command: "gh pr view 3" }), "allow");
  assert.equal(decide("Bash", { command: 'echo "run gh pr create later"' }), "allow");
  assert.equal(decide("Bash", { command: "gh pr create --help" }), "allow");
});

test("records the pre-PR review only after the other two passes", () => {
  writeRecords({ "code-review": null, "quality-gate": null, "pre-pr-review": null });
  const summary = ["--base", "base-branch", "--summary", "Checks run, findings fixed, none left."];
  let run = record("record", ...summary);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /No bitepilot-code-review pass/);
  assert.match(run.stderr, /No bitepilot-quality-gate pass/);

  run = record("record-code-review", ...summary);
  assert.equal(run.status, 0, run.stderr);
  writeFileSync(join(repo, ".git", "quality-gate.json"), JSON.stringify({ commit: head, base: "base-branch", status: "passed" }));
  run = record("record", ...summary);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(decide("Bash", { command: PR }), "allow");
});

test("refuses to record with uncommitted changes or a short summary", () => {
  assert.equal(record("record-code-review", "--base", "base-branch", "--summary", "short").status, 1);
  writeFileSync(join(repo, "a.txt"), "three\n");
  try {
    const run = record("record-code-review", "--base", "base-branch", "--summary", "Checks run, findings fixed, none left.");
    assert.equal(run.status, 1);
    assert.match(run.stderr, /uncommitted changes/);
  } finally {
    git("checkout", "--", "a.txt");
  }
});
