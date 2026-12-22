# Security and privacy assessment

## Risk-ranked findings

| Risk | Severity | Evidence / impact | Required control and verification |
|---|---|---|---|
| Client-only admin gate | Critical | `AdminAuthWrapper` checks MD5 in browser, stores authorization in sessionStorage; absent store code grants access. Any user can inspect/alter client state. | Remove as security control; real auth plus role/membership checks in API and Firestore rules. Test direct API/Firestore requests as anonymous, customer and another tenant. |
| Unscoped order listener | Critical | `Homepage` subscribes to complete `orders` then filters by store in memory. Could expose names, user IDs, products and order activity across businesses. | Query by tenant/location; deny cross-tenant reads in rules; emulator IDOR tests with two businesses. |
| Authentication is not provider session | Critical | `getAuth` is initialized but phone flow stores plain profile objects in sessionStorage and reads/writes Firestore under IDs returned by unauthenticated API; OTP response mismatch in admin wrapper. | Use managed Firebase Auth phone or other approved provider; bind membership to authenticated subject; test replay, expiry, brute force, revoked user. |
| OTP protocol weaknesses | High | Ignored backend variants use `Math.random`, in-memory Map, unrestricted send/verify, error details, permissive CORS. Multi-instance OTP state disappears; no rate limit/attempt cap. | Use managed verification or cryptographically secure single-use challenge, bounded attempts, per-number/IP throttling, generic errors, secure TTL store and monitoring. |
| Order/payment integrity | High | Client supplies item/total/status; no evidenced trusted server validation/payment confirmation; order writes may partially succeed. | Server validates current price/availability and idempotency; payment status separate; no card data; transaction and invariants tests. |
| Rules/config absent from tracked repo | High | No Firestore/Storage rules or firebase.json found in tracked root; ignored backend contains local secrets config. | Export/inspect deployed rules, project IAM, CORS and App Check state through authorized project access; commit reviewed rules; never include .env. |
| PII in logs | Medium-high | `OrderService` logs cart/payload and records contain user/customer info; backend logs provider errors. | Structured allowlisted logs, redact phone/name/order content; retention and access review; scan log examples. |
| File upload ownership | Medium-high | Firebase Storage upload/delete utilities and gallery; no tracked Storage rules. | Validate file type/size, tenant-bound paths, content access and deletion; malware scanning only if justified by threat/use. |
| Third-party external assets | Medium | Remote success GIF, map embeds, externally hosted menu imagery and QR API may leak request metadata or break. | Use licensed merchant-provided assets, disclose embedded third parties; local QR generation if needed; fallback behavior. |

## Threat model (pilot)

Assets: merchant menu/prices, customer names/phone/order details, receipts, staff membership, business metrics, SMS credentials and cloud project. Actors: customer, disgruntled/ex-employee, neighboring merchant, bot/SMS abuser, compromised staff device, malicious file uploader, provider outage. Trust boundaries: browser↔Auth/API/Firestore, public menu↔merchant data, cloud function↔SMS provider, upload↔Storage, production↔local developer machine.

Primary threats: IDOR/cross-tenant query; forged totals/statuses; duplicate order/payment; admin role escalation; OTP brute force/replay/cost abuse; personal data leak through logs/exports; malicious oversized/incorrect uploads; lost order during retry/offline; compromised provider credential; backup exposure.

Controls: deny by default; least privilege; server-authoritative invariants; short-lived tokens; sensitive operations re-auth; idempotency; quotas/rate limits; validation/escaping; secure secrets; dependency updates; audit events; encryption in transit/at rest managed by provider; tested backup/restore; incident playbook.

## Data handling

Collect only data needed for order fulfillment and support. Define purpose and controller/operator roles, retention and deletion per data type. Do not include phone numbers or raw receipts in analytics. Document subprocessors, transfer regions and access controls. Separate order service notifications from marketing consent. Honor POPIA access/correction/objection/deletion rights subject to applicable legal retention and merchant contract.

## Release gate

Before pilot: review actual deployed rules and IAM; test rules with at least two tenant fixtures; rotate any confirmed exposed **secret credentials** (public Firebase web config is not equivalent to a service-account secret, but API restrictions and rules still matter); confirm no credentials are tracked; verify OTP/provider sandbox; threat-model order retry; test backup/restore and incident contacts. Do not make external credential changes until authorized project owner determines scope.
