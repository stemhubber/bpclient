# Backend/API proposal

> **Superseded for the pilot, 22 December 2026.** The requests to build are in section 5 of [pilot-architecture.md](../03-architecture/pilot-architecture.md). `openapi.yaml` also describes the older proposal.

**Status:** Proposed contract outline only. It is not a final API contract until roles, order/payment flow and client mode are approved. Use HTTPS JSON, version routes under `/v1`, consistent errors and authenticated identity claims.

## Proposed endpoint inventory

| Method/path | Purpose | Auth / tenant check | Idempotency |
|---|---|---|---|
| `POST /v1/businesses` | Create business and owner membership | Authenticated; subject becomes initial owner | Request key recommended |
| `GET /v1/businesses/{businessId}` | Read business settings | Active member | — |
| `PATCH /v1/businesses/{businessId}` | Update profile/open state | Owner/manager allowlist | Version precondition |
| `POST /v1/businesses/{businessId}/members/invitations` | Invite staff | Owner | Idempotent invite key |
| `GET/POST /v1/businesses/{businessId}/menu-items` | List/create items | Public published read; member write | Create key |
| `PATCH/DELETE /v1/businesses/{businessId}/menu-items/{itemId}` | Change/hide item | Owner/manager; same business | Version precondition |
| `POST /v1/businesses/{businessId}/orders` | Validate and accept order | Public customer flow or authenticated staff; business must be open | **Required `Idempotency-Key`** |
| `GET /v1/businesses/{businessId}/orders` | Scoped queue/history, cursor paging | Active member; role/location filter | — |
| `GET /v1/orders/{orderId}` | Order/receipt/status detail | Customer scoped access token or active member; opaque ID is insufficient | — |
| `POST /v1/orders/{orderId}/transitions` | Change kitchen state | Active kitchen/manager membership | Event key, expected version |
| `GET /v1/orders/{orderId}/receipt` | Render stable receipt snapshot | Authorized customer or member | — |
| `GET /v1/businesses/{businessId}/reports/daily` | Daily summary with definitions | Owner/manager | Cached by window/version where useful |
| `GET /v1/businesses/{businessId}/export` | Export merchant-owned records | Owner, re-auth if sensitive | Async export job if volume requires |

## Schemas and validation

Proposed order request:

```json
{
  "locationId": "loc_opaque",
  "items": [{"menuItemId": "item_opaque", "quantity": 2, "options": []}],
  "customer": {"name": "optional", "phone": "optional"},
  "note": "optional",
  "fulfillment": "pickup"
}
```

Client must not submit authoritative total, unit price, status, payment success, business ID other than route scope, or staff actor. Server snapshots menu name/price/version, validates quantity/options, calculates integer minor units, assigns IDs and timestamps, and stores idempotency result. Reject unavailable/changed items with `409 MENU_CHANGED` and current safe data. Define note/phone limits and minimize PII before coding.

## Error format

```json
{"error":{"code":"ORDER_CONFLICT","message":"The order changed. Refresh and try again.","requestId":"req_...","details":[]}}
```

Use HTTP 400 malformed, 401 unauthenticated, 403 unauthorized, 404 not found (avoid tenant existence leak), 409 state/version/idempotency conflict, 422 domain validation, 429 abuse limit, 5xx transient server error. Never return provider stack traces, secrets or raw personal data.

## Query behavior

Cursor pagination, bounded date ranges, stable sort by `createdAt` then ID, explicit timezone and status filters. Do not scan unbounded collections. Tenant/location predicates are mandatory. Define indexes with rules/query tests, and measure listener reads.

## Webhooks and external providers

No payment webhook is proposed in MVP. If a gateway is approved later: verify raw-body signature/timestamp, reject replay, persist provider event ID uniquely, process idempotently, acknowledge only after durable enqueue/processing, reconcile asynchronous states and record refunds separately. Provider API credentials live in secret configuration. SMS only sends consented/necessary messages and uses a dedupe key where provider supports it.

## Audit events

Record membership invite/revoke, menu change, order create/transition/cancel, payment assertion/refund, receipt correction, export and privileged support access. Avoid logging OTPs and full message/phone payloads.
