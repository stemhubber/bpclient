# Integration inventory

| Provider/service | Purpose and source | Status / credentials | MVP need, cost and fallback |
|---|---|---|---|
| Firebase Auth/Firestore | `src/services/firebase.js`; user/order/product/visit/review/alert operations | SDK configured in source; no live auth/rules/project status verified. Frontend Firebase web config is public client configuration, but rules/API restrictions must protect data. | Firebase likely simplest pilot substrate. Firestore pricing is usage-based; daily free quota documented; set limits/alerts. Offline/local emulator for dev. |
| Firebase Storage | `MediaController`, `GalleryController` | Upload/list/delete code exists; no tracked Storage rules; active bucket/account not verified | Needed for merchant images if retained. Use scoped paths and type/size rules; fallback initials/placeholder. |
| Twilio SMS | `backend/api` ignored implementations use env names `TWILIO_SID`, `TWILIO_TOKEN`, `TWILIO_PHONE`; `UserController` calls OTP endpoints | Credential values intentionally not inspected; deployed account/endpoint health unknown. Two duplicate implementations found. | OTP only if selected auth path; current official South Africa outbound price US$0.1355/segment plus possible fees. Fallback: managed auth/provider alternative or email/authenticator after user validation. |
| Render endpoint | `UserController` default base `https://mapss-s29y.onrender.com` | Call exists; ownership, deployment and health not checked | Avoid coupling API host; require authenticated endpoint and sandbox health check before use. |
| Vonage SDK | Root package dependency | No usage found in tracked source | Not MVP evidenced; remove only in approved cleanup after full repository search/owner review. |
| Google Maps embed / location | store site and registration pages | Public embed URLs in UI; key/usage requirements not verified | Optional storefront benefit; use only with privacy, quota and key restrictions checked; simple address/link fallback. |
| QR Server external endpoint | `PrintModal.jsx` builds API URL | Remote QR generation call, no credential | Replace with in-process QR library if QR is required; alternatively stable clickable menu URL. New dependency needs cost/license review. |
| External image/GIF URLs | store seed, success overlay, remote menu images | Mixed provider-hosted/merchant images, lifecycle unknown | Use merchant-owned licensed media; local fallback; avoid remote call for receipt/order core. |
| Tesseract.js OCR | dependency and `MenuOCRProductForm` | Browser package present; feature accuracy and use unverified | Optional assist, manual review mandatory; CPU/device test before inclusion. |
| Payment gateway | No gateway in checkout code; `instore` payment method | No processor configured/evidenced | Not MVP unless owner decision requires. If added, sandbox-only first, provider-specific checkout/webhooks/reconciliation/refunds and fee comparison. |
| Email/analytics/crash reporting | None found in tracked BitePilot source | Unknown beyond source | Not required for initial pilot; add only with privacy/cost justification. |

## Credential recovery plan

1. Identify owner of Firebase, Render and Twilio accounts/deployments through authorized account access. Never paste secrets into logs/docs.
2. Determine the actually deployed OTP service and retire duplicate/inactive paths only after dependency confirmation.
3. Rotate credentials only if exposed/compromised or owner authorizes; move valid secrets into secret manager/environment scoped by dev/stage/prod.
4. Implement local mocks and emulator; test SMS provider only with approved sandbox/test destination; no live messages or paid calls during discovery.
5. Record provider account owner, billing, renewal, use limits, incident contact and key rotation process.
6. Verify provider availability with harmless health/status checks and sandbox behavior; do not infer expiry from source age.
