# Known issues register

> **Superseded for the current code** by [KNOWN-ISSUES.md](../KNOWN-ISSUES.md) (22 December 2026). Kept as the October audit; some issues here are fixed.

Confirmed refers to source-observed behavior; no live production reproduction was performed. Severity estimates combine likely exposure and impact, and should be updated after rules/config verification.

| ID | Status / severity | Evidence and impact | Workaround | Proposed fix / verification |
|---|---|---|---|---|
| BP-SEC-01 | Confirmed in code / Critical | `src/auth/AdminAuthWrapper.jsx`: client MD5 check, sessionStorage token, missing code auto-authorizes | None acceptable as security control | Managed auth + server/rules role check; test forged browser state and direct API |
| BP-SEC-02 | Confirmed in code / Critical | `src/main/Homepage.jsx`: listener reads all orders, filters by store client-side | Unknown; deployed rules may constrain but absent from tracked repo | Scoped listener and deny-by-default rules; two-tenant emulator test |
| BP-AUTH-01 | Confirmed in code / Critical | `UserController` uses external OTP then Firestore user ID; sessionStorage profile; no Auth sign-in in path | Unknown production deployment behavior | Provider-authenticated identity; user/role tests and revocation |
| BP-AUTH-02 | Confirmed mismatch / High | OTP function returns `{success,userId}` while `AdminAuthWrapper.verifyOTP` expects `response.verified`; controller returns userId value | None verified | Define typed response and test full recovery flow |
| BP-AUTH-03 | Confirmed in ignored local code / High | OTP uses `Math.random`, in-memory Map, no attempt/send rate limit; multiple duplicated copies | Deployment unknown | Replace with managed verification or hardened challenge; abuse tests |
| BP-ORD-01 | Confirmed in code / High | Each product becomes separate order doc; sequential writes; errors swallowed; empty array is truthy | Unknown manual reconciliation | Atomic order aggregate, typed errors, idempotency; inject mid-write failure |
| BP-ORD-02 | Confirmed in code / High | Client total/payment status and order number; no server price validation | Staff manually verify totals outside app, if done | Server snapshot and transaction; concurrent submit tests |
| BP-ANA-01 | Confirmed in code / High | Whole collection reads in `getStats`; store ID type mismatch in listener; item docs counted as orders | Do not use figures as financial record pending validation | Defined aggregates with scoped queries; golden dataset test |
| BP-REC-01 | Confirmed in code / High | Receipt time generated at render; receipt relies on route-held state; missing-user dereference risk | Preserve print/save externally after ordering | Persist stable snapshot; refresh/reprint and null-user tests |
| BP-OPS-01 | Confirmed repository state / High | Backend ignored; env files/logs locally present; deployment config unknown | Do not deploy from assumption | Account/deployment inventory; tracked reproducible config and secret scan |
| BP-DOM-01 | Confirmed in code / Medium | IDs/price/storeId timestamps vary; hardcoded stores and remote products coexist | Manual checks | Canonical schema/data validation and migration reconciliation |
| BP-UX-01 | Suspected / Medium | CSS literals and patterns vary; no accessibility audit/tests found | Human review | Keyboard, contrast, screen reader and responsive checks |
| BP-INT-01 | Unknown / High | Render/Twilio endpoint and project credentials/deployment not checked | None | Authorized health/sandbox test; record owner, status and cost |
| BP-DATA-01 | Unknown / High | Current production data and merchant ownership not checked | Preserve all data | Export inventory, consent/ownership and retention decision before migration |

## Status definitions

- **Confirmed in code:** source directly demonstrates the described implementation.
- **Unknown:** requires deployed config, live data, account access, or product validation.
- **Workaround:** only if evidence shows it exists; none is implied by UI.
