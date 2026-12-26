# BitePilot discovery and rebuild plan

**Status:** Discovery and planning draft, prepared 25 October 2026. This is not implementation approval.

This documentation is based on source inspection of `food-ordering-app`, desk research, and one non-mutating test attempt. It has not been validated with restaurant owners, production telemetry, the live Firebase project, or a visual browser session. Facts, risks, recommendations, and unknowns are labeled separately.

## Start here

Updated 22 December 2026. Where an older document differs, these win.

1. [AGENTS.md](../AGENTS.md): rules and workflow for anyone changing the code, people or AI agents.
2. [ARCHITECTURE.md](ARCHITECTURE.md): how the code works today. Also [CONVENTIONS](CONVENTIONS.md), [TESTING](TESTING.md), [DECISIONS](DECISIONS.md), [LEARNINGS](LEARNINGS.md), [KNOWN-ISSUES](KNOWN-ISSUES.md), [ROADMAP](ROADMAP.md) and [coordination/](coordination/ACTIVE-WORK.md).
3. [Handover](10-delivery/handover.md): what to build next, step by step.
4. [Pilot architecture](03-architecture/pilot-architecture.md): data, permissions, order flow and build order.
5. [Screens](05-design/screens.md): every design, with the step that builds it. The [canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) is private to the owner.
6. [Pre-PR review](../.claude/skills/pre-pr-review/SKILL.md): run before every pull request.

## Background and earlier proposals

1. [Review checkpoint](00-review-checkpoint.md) — recommendation, MVP, effort, costs, and decisions needed before implementation.
2. [Repository baseline and technical audit](03-architecture/current-state-audit.md) — source identity, facts, evidence, and major issues.
3. [Feature inventory and MVP](01-product/feature-inventory.md), [requirements](01-product/product-requirements.md), [journeys](01-product/user-journeys.md).
4. [Architecture and domain model](03-architecture/target-architecture.md), [domain model](03-architecture/domain-model.md), [reuse matrix](03-architecture/component-reuse-matrix.md), [API proposal](04-api/api-design.md).
5. [Design audit and tokens](05-design/existing-design-audit.md), [design system](05-design/design-system.md), [screen specification](05-design/screen-inventory.md).
6. [Research register](02-research/research-register.md), [market notes](02-research/market-research.md), [South African context](02-research/south-african-context.md).
7. [Security assessment](06-security/security-audit.md), [integration inventory](08-integrations/integration-inventory.md), [legal drafts](07-legal/).
8. [Quality and operations](09-quality/testing-and-operations.md), [known issues](09-quality/known-issues.md), [roadmap and migration](10-delivery/implementation-roadmap.md).
9. [Engineering plan](10-delivery/engineering-plan.md): incremental hardening path, verified gaps, actionable tickets and implementation status. Supersedes the rebuild sequencing in the roadmap.

## Source boundary

- BitePilot source audited: `C:\Users\amahl\Downloads\applications\food-ordering-app`, Git remote `stemhubber/bpclient`, branch `main`, HEAD `baef8dc`.
- Webilo source confirmed separately: `C:\Users\amahl\Downloads\applications\smart-shop`; distinct `smart-shop` package identity, Webilo brand/assets, repositories and product documents. It was inspected only to identify the boundary.
- `C:\Users\amahl\Downloads\BitePilotDemo` exists but contains no files when inspected.
- BitePilot worktree already had modified and untracked files before this audit. Those changes were left untouched. The local `backend/` tree is ignored and not tracked in Git, although it contains candidate server code and local `.env` files. No environment-file values are reproduced here.

## Evidence labels

- **Observed:** directly present in the inspected source or command output.
- **Verified:** exercised by a reproducible, non-production check.
- **Recommendation:** proposed target behavior or engineering choice.
- **Unknown:** needs access, a product decision, or customer validation.

The documentation describes a planning proposal, not a claim of legal compliance, production security, integration health, successful deployment, or passing tests.
