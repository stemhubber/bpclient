# Privacy and data-handling plan

## Data inventory to verify

| Data | Observed location | Purpose proposal | Controls / unresolved |
|---|---|---|---|
| Customer name, phone, user ID | sessionStorage, `users`, order documents | Order fulfillment, receipt/status/support | Minimize; authorization, retention, access/correction/deletion; confirm whether phone is necessary |
| Order and product snapshots | `orders` Firestore collection | Kitchen, customer status, receipt, merchant reporting | Tenant scoping, integrity, export, accounting retention |
| Merchant profile/contact/images | hardcoded store data, product docs, Storage | Storefront and fulfillment | Ownership, publication consent, image rights and data region |
| Visit analytics | `visits` collection, browser session storage | Store traffic summary | Avoid identifiable tracking where aggregate counts suffice; explain purpose/retention |
| OTP challenges | ignored server in-memory Map | Verify phone holder | Use managed provider; never log/store plaintext challenge longer than needed |
| Operational logs | browser console / server logs | Troubleshooting | Remove payload logging, redact PII, access/retention limits |
| Secrets | local ignored `.env` files and runtime config | Provider access | Do not copy; inspect only via approved secret manager; rotate if exposure is confirmed |

## Proposed handling rules

1. Publish a data-flow map and assign responsible party/operator by each purpose.
2. Collect only required fields; allow guest ordering only if customer support and order access can be protected.
3. Keep account profile separate from merchant membership and order snapshots.
4. Restrict tenant queries/rules and admin export; audit export and privileged access.
5. Define retention by record class and tax/contract obligations; explain backup expiry/deletion limits.
6. Provide data-subject and merchant request handling with identity checks and service-level ownership.
7. Maintain subprocessors, hosting region, cross-border transfer assessment, operator contracts and incident notification path.
8. Do not use customer/order information for marketing or AI training by default.

These are controls to implement, not claims about the current deployment.
