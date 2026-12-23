// Quality gate on new code, in the style of SonarQube:
//
//   npm run quality -- --base <branch> [--record] [--report <file>] [--no-coverage]
//
// "New code" is every line this branch adds or changes since it left <base>,
// as SonarQube counts it for a pull request. The gate passes only when the
// new code has:
//   - no new bugs and no new vulnerabilities,
//   - every new security hotspot reviewed,
//   - maintainability rating A (fixing its code smells would take at most 5%
//     of the time it took to write it),
//   - at least 80% test coverage, and at most 3% duplicated lines,
// and the tests pass. Settings, and the reason for each exclusion, are in
// quality.config.json.
//
// Issues come from SonarSource's own JavaScript rules (eslint-plugin-sonarjs,
// the rules SonarQube runs) plus the app's React rules. An issue counts when
// it sits on a changed line and was not already on <base>. To accept one,
// put `// eslint-disable-next-line <rule> -- <reason>` above it: it is then
// listed under "Accepted", with the reason. Without a reason it still counts.
// For a security hotspot, the reason is the review.
//
// --record saves a pass for this exact commit. The PR gate
// (.claude/hooks/pr-gate.mjs) needs it before a pull request is created.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));
const config = JSON.parse(readFileSync(join(root, "quality.config.json"), "utf8"));
const LIST_LIMIT = 40;
const RATINGS = [
  ["A", 0.05],
  ["B", 0.1],
  ["C", 0.2],
  ["D", 0.5],
  ["E", Infinity],
];

// SonarQube's types for its security rules. Every other rule is a bug when
// ESLint calls it a "problem", and a code smell otherwise.
const VULNERABILITIES = new Set(
  [
    "xml-parser-xxe",
    "weak-ssl",
    "no-weak-keys",
    "unverified-certificate",
    "unverified-hostname",
    "encryption-secure-mode",
    "no-weak-cipher",
    "insecure-jwt-token",
    "session-regeneration",
    "disabled-auto-escaping",
    "post-message",
    "hardcoded-secret-signatures",
    "dompurify-unsafe-config",
    "dynamically-constructed-templates",
  ].map((name) => `sonarjs/${name}`)
);
const HOTSPOTS = new Set([
  ...[
    "code-eval",
    "pseudo-random",
    "no-hardcoded-ip",
    "no-hardcoded-passwords",
    "no-hardcoded-secrets",
    "insecure-cookie",
    "cookie-no-httponly",
    "hashing",
    "cors",
    "csrf",
    "production-debug",
    "file-uploads",
    "file-permissions",
    "no-os-command-from-path",
    "os-command",
    "sql-queries",
    "no-clear-text-protocols",
    "publicly-writable-directories",
    "x-powered-by",
    "content-length",
    "content-security-policy",
    "no-mime-sniff",
    "no-referrer-policy",
    "strict-transport-security",
    "frame-ancestors",
    "disabled-resource-integrity",
    "link-with-target-blank",
    "no-intrusive-permissions",
    "confidential-information-logging",
    "no-ip-forward",
    "slow-regex",
    "super-linear-regex",
    "no-unsafe-unzip",
    "hidden-files",
    "no-mixed-content",
    "web-sql-database",
    "review-blockchain-mnemonic",
    "no-angular-bypass-sanitization",
    "no-session-cookies-on-static-assets",
  ].map((name) => `sonarjs/${name}`),
  "no-eval",
  "no-implied-eval",
  "no-script-url",
  "react/jsx-no-target-blank",
]);
// ESLint calls these "problem", but SonarQube counts them as code smells.
const SMELLS = new Set([
  "no-unused-vars",
  "sonarjs/no-unused-vars",
  "sonarjs/unused-import",
  "sonarjs/no-dead-store",
  "sonarjs/todo-tag",
  "sonarjs/fixme-tag",
]);

// ---------- Small helpers

function stop(message) {
  console.error(message);
  process.exit(2);
}

const git = (...args) =>
  // eslint-disable-next-line sonarjs/no-os-command-from-path -- reviewed: git is found on the developer's own PATH, like every other git command they run.
  execFileSync("git", ["-c", "core.quotePath=false", ...args], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });

const toRepoPath = (base, path) => relative(root, resolve(base, path)).split(sep).join("/");

function globToRegExp(glob) {
  let depth = 0;
  const source = glob.replace(/\*\*\/|\*\*|\*|\?|[{},]|[.+^$()|[\]\\]/g, (token) => {
    switch (token) {
      case "**/":
        return "(?:.*/)?";
      case "**":
        return ".*";
      case "*":
        return "[^/]*";
      case "?":
        return "[^/]";
      case "{":
        depth++;
        return "(?:";
      case "}":
        depth--;
        return ")";
      case ",":
        return depth > 0 ? "|" : ",";
      default:
        return `\\${token}`;
    }
  });
  return new RegExp(`^${source}$`);
}

const matcher = (globs) => {
  const patterns = globs.map(globToRegExp);
  return (path) => patterns.some((pattern) => pattern.test(path));
};
const isSource = matcher(config.sources);
const isExcluded = matcher(config.exclude);
const isTest = matcher(config.tests);
const coverageExcluded = matcher(Object.keys(config.coverageExclusions));
const inScope = (path) => config.extensions.includes(extname(path)) && isSource(path) && !isExcluded(path);

// A line of code: not blank and not only a comment.
function isCodeLine(text) {
  const line = text.trim();
  return line !== "" && !/^(?:\/\/|\/\*|\*)/.test(line);
}

const percent = (part, whole) => (whole === 0 ? null : (100 * part) / whole);
const showPercent = (value) => (value === null ? "no new lines" : `${value.toFixed(1)}%`);

function ranges(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts = [];
  for (const n of sorted) {
    const last = parts.at(-1);
    if (last && n === last[1] + 1) last[1] = n;
    else parts.push([n, n]);
  }
  return parts.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", ");
}

// ---------- Options

function parseArgs(argv) {
  const args = { base: "", report: "", record: false, coverage: true };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--record") args.record = true;
    else if (arg === "--no-coverage") args.coverage = false;
    else if (arg === "--base" || arg === "--report") args[arg.slice(2)] = String(argv[++i] || "");
    else stop(`Unknown option: ${arg}`);
  }
  if (!args.base) stop("Give --base <branch>: the branch the pull request will merge into.");
  if (args.record && !args.coverage) stop("--record needs coverage; leave out --no-coverage.");
  return args;
}

// ---------- New code

// Every line added or changed since the branch left <base>, by file.
function changedLines(mergeBase) {
  // Against the working tree, the same text that is linted and covered. With
  // no uncommitted changes, that is HEAD.
  const diff = git("diff", "-U0", "--find-renames", "--no-color", "--no-ext-diff", mergeBase);
  const files = new Map();
  let oldPath = null;
  let current = null;
  for (const line of diff.split("\n")) {
    if (line.startsWith("--- ")) oldPath = line.startsWith("--- a/") ? line.slice(6).trimEnd() : null;
    else if (line.startsWith("+++ ")) current = startFile(files, line, oldPath);
    else if (current && line.startsWith("@@")) addHunk(current, line);
  }
  return files;
}

function startFile(files, line, oldPath) {
  if (!line.startsWith("+++ b/")) return null;
  const path = line.slice(6).trimEnd();
  const file = { path, oldPath, lines: new Set() };
  files.set(path, file);
  return file;
}

function addHunk(file, line) {
  const [, start, count] = /\+(\d+)(?:,(\d+))?/.exec(line);
  const total = count === undefined ? 1 : Number(count);
  for (let n = Number(start); n < Number(start) + total; n++) file.lines.add(n);
}

// ---------- Issues

function sonarScopes() {
  const plugin = require("eslint-plugin-sonarjs");
  const folder = dirname(require.resolve("eslint-plugin-sonarjs"));
  return Object.entries(plugin.rules).map(([name, rule]) => {
    const key = /rspec\/(S\d+)\//.exec(rule.meta?.docs?.url || "")?.[1];
    const metaFile = key ? join(folder, key, "generated-meta.js") : "";
    const scope = metaFile && existsSync(metaFile) ? require(metaFile).scope : "Main";
    return [`sonarjs/${name}`, scope || "Main"];
  });
}

function eslintConfig() {
  const scopes = sonarScopes();
  const offWhere = (scope) => Object.fromEntries(scopes.filter(([, s]) => s === scope).map(([rule]) => [rule, "off"]));
  return {
    root: true,
    // ESLint skips folders that start with a dot unless told otherwise.
    ignorePatterns: ["!.claude/"],
    extends: ["react-app", "react-app/jest", "plugin:sonarjs/recommended-legacy"],
    // sonarjs/no-unused-vars and sonarjs/unused-import report the same things.
    rules: { "no-unused-vars": "off", ...config.rules },
    overrides: [
      // SonarQube runs its test rules on tests only, and its other rules on the rest.
      { files: config.tests, rules: offWhere("Main") },
      { files: ["**/*"], excludedFiles: config.tests, rules: offWhere("Tests") },
    ],
  };
}

function classify(ruleId, meta) {
  if (!ruleId) return "bug"; // The file could not be read as JavaScript.
  if (VULNERABILITIES.has(ruleId)) return "vulnerability";
  if (HOTSPOTS.has(ruleId) || ruleId.startsWith("sonarjs/aws-")) return "hotspot";
  if (SMELLS.has(ruleId)) return "smell";
  return meta?.type === "problem" ? "bug" : "smell";
}

function minutesToFix(issue) {
  if (issue.rule === "sonarjs/cognitive-complexity") {
    const [, from, allowed] = /from (\d+) to the (\d+)/.exec(issue.message) || [];
    if (from) return 5 + Number(from) - Number(allowed);
  }
  return config.debt.minutesPerSmell;
}

const issueKey = (message, lines) => `${message.ruleId}|${(lines[message.line - 1] || "").trim()}`;

// Issues already on <base> in the same file, counted by rule and line text, so
// a line that only moved does not bring its old issues with it.
async function baseIssues(eslint, file, mergeBase) {
  const counts = new Map();
  if (!file.oldPath) return counts;
  let text;
  try {
    text = git("show", `${mergeBase}:${file.oldPath}`);
  } catch {
    return counts;
  }
  const [result] = await eslint.lintText(text, { filePath: join(root, file.oldPath) });
  const lines = text.split(/\r?\n/);
  for (const message of [...result.messages, ...(result.suppressedMessages || [])]) {
    const key = issueKey(message, lines);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

function toIssue(file, message, meta, suppression) {
  const issue = {
    file: file.path,
    line: message.line || 1,
    rule: message.ruleId || "parse-error",
    message: message.message,
    type: classify(message.ruleId, meta),
    reason: suppression?.justification?.trim() || "",
  };
  issue.minutes = issue.type === "smell" ? minutesToFix(issue) : 0;
  return issue;
}

async function findIssues(files, texts, mergeBase) {
  process.env.NODE_ENV ||= "development"; // The React rules' parser needs it.
  const { ESLint, SourceCode } = require("eslint");
  // Some SonarJS rules call these ESLint 9 methods. The app has ESLint 8,
  // whose syntax nodes already carry the same values.
  SourceCode.prototype.getRange ??= (node) => node.range;
  SourceCode.prototype.getLoc ??= (node) => node.loc;
  const eslint = new ESLint({ cwd: root, useEslintrc: false, baseConfig: eslintConfig() });
  const issues = [];
  for (const file of files) {
    const lines = texts.get(file.path);
    const [result] = await eslint.lintText(lines.join("\n"), { filePath: join(root, file.path) });
    const meta = eslint.getRulesMetaForResults([result]);
    const before = await baseIssues(eslint, file, mergeBase);
    const found = [
      ...result.messages.map((message) => [message, null]),
      ...(result.suppressedMessages || []).map((message) => [message, message.suppressions?.[0]]),
    ];
    // An issue is new only as many times as the whole file has more of it than
    // the base had: a moved line brings nothing new, a copied one does.
    const added = new Map();
    for (const [message] of found) {
      const key = issueKey(message, lines);
      added.set(key, (added.get(key) || 0) + 1);
    }
    for (const [key, count] of before) added.set(key, (added.get(key) || 0) - count);
    for (const [message, suppression] of found) {
      if (!file.lines.has(message.line || 1)) continue;
      const key = issueKey(message, lines);
      if ((added.get(key) || 0) <= 0) continue;
      added.set(key, added.get(key) - 1);
      issues.push(toIssue(file, message, meta[message.ruleId], suppression));
    }
  }
  return issues;
}

// ---------- Coverage

function runTests(folder) {
  const runs = [
    {
      name: "App tests",
      cwd: root,
      command: `npx --no-install react-scripts test --watchAll=false --coverage --coverageReporters=lcov --coverageDirectory="${join(folder, "app")}"`,
      env: { CI: "true" },
      lcov: join(folder, "app", "lcov.info"),
    },
  ];
  if (existsSync(join(root, "functions", "package.json"))) {
    const build = existsSync(join(root, "functions", "build.mjs")) ? "node build.mjs && " : "";
    runs.push({
      name: "Functions tests",
      cwd: join(root, "functions"),
      command: `${build}node --test --experimental-test-coverage --test-reporter=dot --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination="${join(folder, "functions.lcov")}"`,
      env: {},
      lcov: join(folder, "functions.lcov"),
      bundle: "functions/lib/index.js",
    });
  }
  const coverage = new Map();
  const results = [];
  for (const run of runs) {
    console.log(`\n=== ${run.name}, with coverage ===\n`);
    const result = spawnSync(run.command, { cwd: run.cwd, stdio: "inherit", shell: true, env: { ...process.env, ...run.env } });
    results.push({ name: run.name, ok: result.status === 0 });
    const report = readLcov(run.lcov, run.cwd);
    if (run.bundle) unbundle(report, run.bundle);
    mergeCoverage(coverage, report);
  }
  return { coverage, results };
}

// ---------- Source maps
// Node measures the functions bundle line by line. Its own source map option
// puts lines a few places off for esbuild bundles, so the bundle's lines are
// mapped back to the original files here.

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeSegment(text) {
  const values = [];
  let value = 0;
  let shift = 0;
  for (const char of text) {
    const digit = BASE64.indexOf(char);
    value += (digit & 31) << shift;
    if (digit & 32) {
      shift += 5;
      continue;
    }
    values.push(value & 1 ? -(value >>> 1) : value >>> 1);
    value = 0;
    shift = 0;
  }
  return values;
}

// For each line of the bundle, the original [source index, line] pairs on it.
function bundleLines(map) {
  const lines = new Map();
  let source = 0;
  let line = 0;
  map.mappings.split(";").forEach((segments, i) => {
    for (const segment of segments.split(",").filter(Boolean)) {
      const [, sourceDelta, lineDelta] = decodeSegment(segment);
      if (sourceDelta === undefined) continue;
      source += sourceDelta;
      line += lineDelta;
      lines.set(i + 1, [...(lines.get(i + 1) || []), [source, line + 1]]);
    }
  });
  return lines;
}

function unbundle(report, bundle) {
  const entry = report.get(bundle);
  const mapFile = join(root, `${bundle}.map`);
  if (!entry || !existsSync(mapFile)) return;
  report.delete(bundle);
  const map = JSON.parse(readFileSync(mapFile, "utf8"));
  const sources = map.sources.map((source) => toRepoPath(dirname(mapFile), join(map.sourceRoot || "", source)));
  for (const [generated, places] of bundleLines(map)) {
    const hits = entry.lines.get(generated);
    if (hits === undefined) continue;
    for (const [source, line] of places) {
      if (!report.has(sources[source])) report.set(sources[source], { lines: new Map(), branches: new Map() });
      const target = report.get(sources[source]);
      target.lines.set(line, Math.max(target.lines.get(line) || 0, hits));
    }
    const branches = entry.branches.get(generated);
    const [first] = places;
    if (branches && first) report.get(sources[first[0]]).branches.set(first[1], branches);
  }
}

// One lcov report, by file: hits per line, and branches per line.
function readLcov(file, base) {
  const report = new Map();
  if (!existsSync(file)) return report;
  let entry = null;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (line.startsWith("SF:")) {
      entry = { lines: new Map(), branches: new Map() };
      report.set(toRepoPath(base, line.slice(3)), entry);
    } else if (entry && line.startsWith("DA:")) {
      const [n, hits] = line.slice(3).split(",").map(Number);
      entry.lines.set(n, Math.max(entry.lines.get(n) || 0, hits));
    } else if (entry && line.startsWith("BRDA:")) {
      addBranch(entry.branches, line.slice(5).split(","));
    }
  }
  return report;
}

function addBranch(branches, [line, , , taken]) {
  const counts = branches.get(Number(line)) || { total: 0, covered: 0 };
  counts.total++;
  if (taken !== "-" && Number(taken) > 0) counts.covered++;
  branches.set(Number(line), counts);
}

// The first report that has a file decides which of its lines are code: the
// app's report lists statements only, while Node's lists every line of a
// function, closing brackets too. A later report can only mark more of those
// lines, and branches, as run.
function mergeCoverage(coverage, report) {
  for (const [path, entry] of report) {
    const kept = coverage.get(path);
    if (!kept) {
      coverage.set(path, entry);
      continue;
    }
    for (const [n, hits] of entry.lines) if (hits > 0 && kept.lines.has(n)) kept.lines.set(n, Math.max(kept.lines.get(n), hits));
    for (const [n, counts] of entry.branches) {
      const old = kept.branches.get(n);
      if (old && counts.total === old.total && counts.covered > old.covered) kept.branches.set(n, counts);
    }
  }
}

// Coverage the way SonarQube counts it: lines and branches together.
function newCodeCoverage(files, texts, coverage) {
  const totals = { lines: 0, covered: 0, branches: 0, branchesCovered: 0, uncovered: new Map() };
  for (const file of files) {
    if (isTest(file.path) || coverageExcluded(file.path)) continue;
    const entry = coverage.get(file.path);
    for (const n of file.lines) addLineCoverage(totals, file.path, n, texts.get(file.path)[n - 1] || "", entry);
  }
  const done = totals.covered + totals.branchesCovered;
  return { ...totals, percent: percent(done, totals.lines + totals.branches) };
}

function addLineCoverage(totals, path, n, text, entry) {
  if (!isCodeLine(text)) return;
  // A file no test loaded has no entry: all of its code counts as not run.
  const hits = entry ? entry.lines.get(n) : 0;
  if (hits === undefined) return; // Not a statement, such as a closing bracket.
  totals.lines++;
  if (hits > 0) totals.covered++;
  else totals.uncovered.set(path, [...(totals.uncovered.get(path) || []), n]);
  const branches = entry?.branches.get(n);
  if (branches) {
    totals.branches += branches.total;
    totals.branchesCovered += branches.covered;
  }
}

// ---------- Duplication

function normalisedLines(lines) {
  const kept = [];
  lines.forEach((text, i) => {
    const line = text.trim();
    if (!isCodeLine(line) || /^import\b|^export .* from /.test(line) || /^[\])};,]+$/.test(line)) return;
    kept.push({ n: i + 1, text: line });
  });
  return kept;
}

// Marks every line that belongs to a block found more than once in the project.
function duplicatedLines(projectFiles, readLines) {
  const { minLines, minChars } = config.duplication;
  const places = new Map();
  const normalised = new Map();
  for (const path of projectFiles) {
    const kept = normalisedLines(readLines(path));
    normalised.set(path, kept);
    for (let i = 0; i + minLines <= kept.length; i++) {
      const block = kept.slice(i, i + minLines).map((line) => line.text).join("\n");
      if (block.replace(/\s/g, "").length < minChars) continue;
      places.set(block, [...(places.get(block) || []), [path, i]]);
    }
  }
  const marked = new Map();
  for (const found of places.values()) {
    for (const [path, i] of found) {
      // A copy elsewhere, or in the same file without overlapping this block.
      // (Ten identical lines in a row are not a copy of themselves.)
      const others = found.filter(([other, j]) => other !== path || Math.abs(i - j) >= minLines).map(([other]) => other);
      if (others.length) markBlock(marked, path, normalised.get(path).slice(i, i + minLines), others);
    }
  }
  return marked;
}

function markBlock(marked, path, lines, others) {
  if (!marked.has(path)) marked.set(path, new Map());
  for (const { n } of lines) marked.get(path).set(n, new Set([...(marked.get(path).get(n) || []), ...others]));
}

function newCodeDuplication(files, texts, marked) {
  let lines = 0;
  let duplicated = 0;
  const blocks = [];
  for (const file of files) {
    if (isTest(file.path)) continue;
    const lineTexts = texts.get(file.path);
    const dupes = marked.get(file.path) || new Map();
    const here = [...file.lines].filter((n) => isCodeLine(lineTexts[n - 1] || ""));
    const repeated = here.filter((n) => dupes.has(n));
    lines += here.length;
    duplicated += repeated.length;
    if (repeated.length) blocks.push({ file: file.path, lines: repeated, also: new Set(repeated.flatMap((n) => [...dupes.get(n)])) });
  }
  return { lines, duplicated, blocks, percent: percent(duplicated, lines) };
}

// ---------- Gate

function rating(ratio) {
  return RATINGS.find(([, limit]) => ratio <= limit)[0];
}

function measure(issues, cover, dupes, newLinesOfCode) {
  const open = issues.filter((issue) => !issue.reason);
  const count = (type, list = open) => list.filter((issue) => issue.type === type).length;
  const minutes = open.reduce((sum, issue) => sum + issue.minutes, 0);
  const ratio = newLinesOfCode ? minutes / (newLinesOfCode * config.debt.minutesPerLine) : 0;
  const hotspots = count("hotspot", issues);
  return {
    bugs: count("bug"),
    vulnerabilities: count("vulnerability"),
    hotspots,
    hotspotsOpen: count("hotspot"),
    hotspotsReviewed: hotspots ? (100 * (hotspots - count("hotspot"))) / hotspots : 100,
    smells: count("smell"),
    minutes,
    ratio,
    rating: rating(ratio),
    coverage: cover,
    duplication: dupes,
    newLinesOfCode,
  };
}

function conditions(m, tests) {
  const gate = config.gate;
  const small = m.newLinesOfCode < gate.smallChangesetLines;
  const skip = small ? `not checked: fewer than ${gate.smallChangesetLines} new lines` : "";
  const list = [
    ["New bugs", m.bugs, `${gate.newBugs}`, m.bugs <= gate.newBugs],
    ["New vulnerabilities", m.vulnerabilities, `${gate.newVulnerabilities}`, m.vulnerabilities <= gate.newVulnerabilities],
    ["Security hotspots reviewed", `${m.hotspotsReviewed.toFixed(0)}% of ${m.hotspots}`, `${gate.hotspotsReviewedPercent}%`, m.hotspotsReviewed >= gate.hotspotsReviewedPercent],
    ["Maintainability rating", `${m.rating} (${(100 * m.ratio).toFixed(1)}% debt, ${m.minutes} min)`, gate.maintainabilityRating, m.rating <= gate.maintainabilityRating],
  ];
  if (tests) {
    const cov = m.coverage.percent;
    const dup = m.duplication.percent;
    list.push(
      ["Coverage on new code", skip || showPercent(cov), `at least ${gate.coveragePercent}%`, small || cov === null || cov >= gate.coveragePercent],
      ["Duplicated lines on new code", skip || showPercent(dup), `at most ${gate.duplicationPercent}%`, small || dup === null || dup <= gate.duplicationPercent],
      ...tests.map((run) => [run.name, run.ok ? "pass" : "fail", "pass", run.ok])
    );
  } else {
    list.push(["Coverage on new code", "not measured (--no-coverage)", `at least ${gate.coveragePercent}%`, false]);
  }
  return list.map(([name, value, threshold, ok]) => ({ name, value: String(value), threshold, ok }));
}

// ---------- Report

function issueList(title, issues) {
  if (!issues.length) return [];
  const lines = [`### ${title} (${issues.length})`, ""];
  for (const issue of issues.slice(0, LIST_LIMIT)) {
    const why = issue.reason ? ` Reason: ${issue.reason}` : "";
    lines.push(`- \`${issue.file}:${issue.line}\` ${issue.message} (\`${issue.rule}\`)${why}`);
  }
  if (issues.length > LIST_LIMIT) lines.push(`- ...and ${issues.length - LIST_LIMIT} more`);
  return [...lines, ""];
}

function coverageSection(cover) {
  if (!cover || !cover.uncovered.size) return [];
  const lines = ["### Changed lines no test runs", ""];
  for (const [file, numbers] of cover.uncovered) lines.push(`- \`${file}\`: ${ranges(numbers)}`);
  return [...lines, ""];
}

function duplicationSection(dupes) {
  if (!dupes || !dupes.blocks.length) return [];
  const lines = ["### Duplicated new lines", ""];
  for (const block of dupes.blocks) lines.push(`- \`${block.file}\`: ${ranges(block.lines)} (also in ${[...block.also].join(", ")})`);
  return [...lines, ""];
}

function render(summary) {
  const { status, conditions: list, issues, metrics, info, warnings } = summary;
  const open = issues.filter((issue) => !issue.reason);
  const ofType = (type) => open.filter((issue) => issue.type === type);
  return [
    `## Quality gate: ${status.toUpperCase()}`,
    "",
    `New code: ${metrics.newLinesOfCode} lines of code in ${info.files} files, since \`${info.base}\` (${info.mergeBase.slice(0, 8)}), at ${info.commit.slice(0, 8)}.`,
    "",
    ...warnings.map((warning) => `> **Warning:** ${warning}`),
    ...(warnings.length ? [""] : []),
    "| Condition | Value | Needed | Result |",
    "| --- | --- | --- | --- |",
    ...list.map((c) => `| ${c.name} | ${c.value} | ${c.threshold} | ${c.ok ? "pass" : "FAIL"} |`),
    "",
    ...issueList("Bugs", ofType("bug")),
    ...issueList("Vulnerabilities", ofType("vulnerability")),
    ...issueList("Security hotspots to review", ofType("hotspot")),
    ...issueList(`Code smells, ${metrics.minutes} min to fix`, ofType("smell")),
    ...issueList("Accepted, with the reason given", issues.filter((issue) => issue.reason)),
    ...coverageSection(metrics.coverage),
    ...duplicationSection(metrics.duplication),
  ].join("\n");
}

// ---------- Record

function saveRecord(info, status, list) {
  const gitDir = resolve(root, git("rev-parse", "--git-dir").trim());
  const record = { commit: info.commit, base: info.base, mergeBase: info.mergeBase, status, conditions: list, at: new Date().toISOString() };
  writeFileSync(join(gitDir, "quality-gate.json"), JSON.stringify(record, null, 2));
  console.log(`Quality gate recorded for ${info.commit.slice(0, 8)} against ${info.base}.`);
}

// ---------- Main

function gatherFiles(mergeBase) {
  const files = [...changedLines(mergeBase).values()].filter((file) => inScope(file.path) && existsSync(join(root, file.path)));
  const texts = new Map(files.map((file) => [file.path, readFileSync(join(root, file.path), "utf8").split(/\r?\n/)]));
  return { files, texts };
}

function warningsFor(dirty, files) {
  const warnings = [];
  if (dirty) warnings.push("Tracked files have uncommitted changes. The report reads them, but only a clean commit can be recorded.");
  const gateFiles = ["quality.config.json", "scripts/quality.mjs", ".claude/hooks/pr-gate.mjs"];
  const touched = git("diff", "--name-only", files.mergeBase, "HEAD", "--", ...gateFiles).trim();
  if (touched) warnings.push(`This branch changes the quality gate itself (${touched.split("\n").join(", ")}). Check those changes by hand.`);
  return warnings;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let mergeBase;
  try {
    mergeBase = git("merge-base", args.base, "HEAD").trim();
  } catch {
    stop(`Base branch "${args.base}" was not found.`);
  }
  const info = { base: args.base, mergeBase, commit: git("rev-parse", "HEAD").trim() };
  const dirty = Boolean(git("status", "--porcelain", "--untracked-files=no").trim());
  if (args.record && dirty) stop("Tracked files have uncommitted changes. Commit them, then run the gate on that commit.");

  const { files, texts } = gatherFiles(mergeBase);
  info.files = files.length;
  const issues = await findIssues(files, texts, mergeBase);
  const newLinesOfCode = files.reduce((sum, file) => sum + [...file.lines].filter((n) => isCodeLine(texts.get(file.path)[n - 1] || "")).length, 0);

  let tests = null;
  let cover = null;
  let dupes = null;
  if (args.coverage) {
    const folder = mkdtempSync(join(tmpdir(), "bitepilot-quality-"));
    const run = runTests(folder);
    rmSync(folder, { recursive: true, force: true });
    tests = run.results;
    cover = newCodeCoverage(files, texts, run.coverage);
    const project = git("ls-files").split("\n").filter((path) => inScope(path) && !isTest(path) && existsSync(join(root, path)));
    const readLines = (path) => texts.get(path) || readFileSync(join(root, path), "utf8").split(/\r?\n/);
    dupes = newCodeDuplication(files, texts, duplicatedLines(project, readLines));
  }

  const metrics = measure(issues, cover, dupes, newLinesOfCode);
  const list = conditions(metrics, tests);
  const status = list.every((c) => c.ok) ? "passed" : "failed";
  const report = render({ status, conditions: list, issues, metrics, info, warnings: warningsFor(dirty, { mergeBase }) });
  console.log(`\n${report}`);
  if (args.report) writeFileSync(args.report, `${report}\n`);
  if (args.record && status === "passed") saveRecord(info, status, list);
  else if (args.record) console.log("Not recorded: the gate did not pass.");
  process.exit(status === "passed" ? 0 : 1);
}

await main();
