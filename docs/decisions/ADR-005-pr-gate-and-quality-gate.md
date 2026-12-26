# ADR-005: Pull requests need a code review and a quality gate

- **Date:** 22 December 2026
- **Status:** In effect on branch `pilot-1-6-quality`. It applies to `pilot` once the owner merges it.

## Context

AI agents open most pull requests here. The owner asked for a code review skill and a SonarQube-like quality skill, used every time a pull request is created. A pre-PR review and its gate already existed ([.claude/skills/pre-pr-review/SKILL.md](../../.claude/skills/pre-pr-review/SKILL.md)).

## Decision

- Two skills:
  - [bitepilot-code-review](../../.claude/skills/bitepilot-code-review/SKILL.md) finds bugs, holes and breaks from the architecture, with each finding confirmed in the code;
  - [bitepilot-quality-gate](../../.claude/skills/bitepilot-quality-gate/SKILL.md) runs `npm run quality`.
- [scripts/quality.mjs](../../scripts/quality.mjs) applies SonarQube's default "Sonar way" gate to the branch's new code:
  - no new bugs or vulnerabilities;
  - every hotspot reviewed;
  - maintainability rating A;
  - at least 80% coverage and at most 3% duplication;
  - the tests passing.

  It uses SonarSource's own JavaScript rules (`eslint-plugin-sonarjs`, a development dependency only). Settings and the reason for each exclusion are in [quality.config.json](../../quality.config.json).
- [.claude/hooks/pr-gate.mjs](../../.claude/hooks/pr-gate.mjs) blocks pull request creation from Claude Code until the code review, the quality gate and the pre-PR review are all recorded for the exact commit and base. It also refuses a pull request with no base, or into `main`.
- The same quality gate runs on GitHub for every pull request ([.github/workflows/checks.yml](../../.github/workflows/checks.yml)), for pull requests made outside Claude Code.

## Alternatives considered

- **SonarCloud or a SonarQube server:** the real product, with a dashboard. It needs an account (handover rule 9: ask the owner first), and SonarQube needs a server. Not chosen for now.
- **ESLint with core rules only:** no new package, but no cognitive complexity, hotspots or Sonar's rule set.
- **A gate that only checks one record:** the existing gate. It did not ensure that both kinds of review happened.

## Reasoning

The gate measures new code only, the way SonarQube does for pull requests, so old screens do not block new work. Local runs work when GitHub's free minutes run out.

## Trade-offs and consequences

- The rule types (bug, vulnerability, hotspot, code smell) are copied by hand in `scripts/quality.mjs`. The plugin does not ship SonarQube's types, so a few may differ from SonarQube's.
- Each pull request takes about a minute longer: the tests run again with coverage.
- The hook only proves that passes were recorded, not that they were done well.
- Agents other than Claude Code are not blocked by the hook; they follow [AGENTS.md](../../AGENTS.md), and the GitHub job checks the quality gate.
- Revisit if the owner wants a SonarCloud dashboard: the thresholds can be carried over unchanged.
