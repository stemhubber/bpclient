# Screen and interaction inventory

> **Superseded for the pilot, 22 December 2026.** The current screens, with links, are in [screens.md](screens.md).

Source route inventory is in `src/main/Homepage.jsx`; manager tabs are in `BusinessManager.jsx`/`Sidebar.jsx`. This specification is limited to verified source surfaces plus MVP requirements.

| Screen | Audience / purpose | Main actions and data | Required states and acceptance |
|---|---|---|---|
| Welcome | Customer/merchant entry | Browse stores, login/about | Responsive hero; keyboard navigation; empty/closed stores; brand preserved |
| Store list/site | Customer discovery | Open business profile, menu/gallery, contact/map | Loading/no published stores; missing images; map consent/performance; location data labeled |
| Public menu | Customer ordering | Browse categories/items, availability, add to cart | Stale menu, out of stock/closed, empty category; price and options readable on mobile |
| Cart/checkout | Customer | Edit quantity/options, note, choose agreed fulfillment/payment | Recalculate server-authoritative totals; stale price conflict; failed submit/retry with same key; no false success |
| Order status | Customer | Track authorized order | Current status/time; unknown or expired reference; not expose other customer data |
| Kitchen queue | Kitchen staff | Accept/start/ready/complete ticket | Scoped, ordered tickets; offline/reconnect; duplicate alert; invalid transition; sound mute; clear high contrast |
| Receipt | Customer/merchant | View/print/reprint | Stable issue time/values; no orders found; print error, retry; print-only layout |
| Business activity | Owner/manager | Select date, inspect summary/chart, drill into orders/export | No-data/low sample; source period and definitions; query error; accessible equivalent for chart |
| Menu manager | Owner/manager | Create/edit/hide/reorder, image | Save pending/success/error, duplicate/invalid price, unsaved changes, permission denied |
| Business profile/status | Owner/manager | Update details/hours/open state | Preview; closed state explanation; invalid contact/location; save recovery |
| Stock (if retained) | Owner/manager | Set availability/count | Distinguish verified counts from suggestions; no inferred ingredient deduction in MVP |
| Alerts/reviews/team/help | Owner/staff | Support/feedback/invitations | Permission-specific content; consent/retention; empty/error; links and keyboard access |
| Sign in/recovery | All users | Authenticate, recover, sign out | Rate limit, challenge timeout/retry, provider unavailable, shared-device sign-out; never client-authorize role |

## Navigation proposal

Customer: Business → Menu → Cart → Confirmation/Receipt → Status. Merchant: Business switch (only if multiple approved) → Orders/Kitchen → Menu → Activity → Settings/Help. Keep public customer routes separate from authenticated manager routes; route guards are usability only, with server/rules checks as authority.
