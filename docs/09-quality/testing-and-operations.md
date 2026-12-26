# Quality and operations plan

> **Current tests and commands:** [TESTING.md](../TESTING.md) (22 December 2026). This October plan remains the target; its "baseline test evidence" is out of date.

## Test layers and release gates

- **Domain unit tests:** totals/currency rounding, quantity/options, store scope, receipt snapshot, status transitions, insight period/filters.
- **Rules/auth tests:** anonymous/public menu access, tenant A vs tenant B reads/writes, role matrix, revoked membership, customer access to own order only.
- **Function integration:** atomic order+ticket, idempotent retries, stale menu conflict, concurrent transition, malformed request, provider failure and retry.
- **UI component tests:** cart editing, accessible form errors, status transitions, loading/empty/offline/permission states, print view.
- **End-to-end:** owner onboarding → menu → test customer order → kitchen state → receipt reprint → summary/export.
- **Manual device checks:** keyboard-only, phone widths, color contrast, reduced motion, printer/browser output, network disconnect/reconnect.
- **Security gates:** emulator rules suite; dependency audit; secret scanning; no PII/OTP in logs; rate-limit tests; direct API IDOR tests.
- **Migration gate:** rehearsal on a copy/export, count/value reconciliation, backup/restore and rollback path.

Critical regression cases: no duplicate order after retry; totals match line snapshots exactly; cross-tenant list/detail denied; invalid state cannot advance; receipt values immutable; report window/timezone and excluded states match documented formulas; webhook event dedup if gateway later exists.

## Baseline test evidence

The CRA test command via `npm.cmd` failed because the sole discovered root suite, `src/App.test.js`, contains no test (`Your test suite must contain at least one test`). The production build compiled successfully to a temporary output directory with ESLint warnings (loose equality, unused variables, missing React effect dependencies and anonymous default export) and stale Browserslist data. Build reflects the current dirty worktree. No claim of tests passing. No additional tests were created or run beyond the requested baseline check.

## Environments and deployment

- `local`: Firebase Emulator Suite and mock SMS; seeded synthetic businesses only.
- `staging`: isolated Firebase project, test phones/data, provider sandbox; never production merchant records.
- `production`: least-privilege cloud IAM, secrets manager, billing budgets/alerts, validated backup, release approval and rollback runbook.

Do not use production credentials in local `.env`; keep secret names in `.env.example` only. Pin runtime and dependency versions. CI runs lint/build/unit/rules/integration checks; deployment uses reviewed migrations/rules before frontend.

## Observability and incident response

Monitor order-accept success/latency, stale/failed state transitions, authentication abuse, SMS failures/cost, listener read volume, export failures and backup completion. Use request/order IDs, redact PII, short retention for operational logs. Alert an on-call owner for sustained order creation failure or cross-tenant policy errors.

Incident playbook: triage and preserve evidence → contain credentials/access → determine data/business impact → notify internal owner and affected merchants promptly → responsible party handles regulator/data-subject notices under POPIA → restore service/data → reconcile orders and communicate → review root cause and controls. Assign contacts before pilot.

## Backup and recovery

Define RPO/RTO with pilot owners. Schedule encrypted backups/exports; test restore to isolated environment; verify record counts/totals; document access, retention and deletion. Budget alerts do not cap Firebase charges; measure Firestore listener/read costs and set operational controls.
