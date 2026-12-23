# Pilot architecture

**Prepared:** 22 December 2026. **Status:** proposal for the owner to approve. Nothing here is built.

Every screen, with its build step: [screens.md](../05-design/screens.md). Starting the build: [handover.md](../10-delivery/handover.md).

This turns the [screens and flows](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) into a build. It keeps the direction in [target-architecture.md](target-architecture.md) (Firebase with trusted server functions, one codebase). Where it differs from the [engineering plan](../10-delivery/engineering-plan.md), section 12 says so.

## 1. What the pilot includes

| In the pilot | After the pilot works | Later |
|---|---|---|
| Menu, order, private order link, receipt | Remember this customer, nearby shops | Live driver map |
| Order board, cancel with a reason, record payment | Counting stock, ready-time estimates | Weekly email |
| Staff sign-in, team, shop setup, menu editing | Specials, ratings, counter screen | Online payment |
| Sold out on or off | Feature suggestions | |
| Delivery areas, fee, last time, "I cannot deliver" | Problem-area warnings, delivery ratings | |
| QR codes with counts, Today summary | | |
| Privacy, terms, My details, 30-day removal | | |
| "If something runs out" choice, and changing one item | | |
| Handover code on delivery | | |
| "Something was wrong" reports | | |
| Check items before Ready | | |

The last four rows come from comparing other delivery apps (section 7a). They have no screens on the canvas yet.

The data model leaves room for the second and third columns. No code is written for them yet.

## 2. The whole system

```mermaid
flowchart LR
  C[Customer phone<br/>no sign-in] -->|place order, add note| API
  K[Order board<br/>signed in] -->|start, ready, collected, minute signal| API
  O[Owner phone<br/>signed in] -->|menu, shop, team, areas| API
  API[api function<br/>checks everything] --> DB[(Firestore)]
  T[sweep<br/>every minute] --> DB
  N[nightly<br/>once a day] --> DB
  T -->|phone alert| O
  DB -->|live: shop, menu, own order| C
  DB -->|live: this shop's orders| K
  DB -->|live: this shop| O
```

One rule explains most of it: **phones read live data directly, but only the server writes.** Screens stay instant, and nobody can change a price, a status or another shop's order from a browser.

There are three functions in total:

| Function | Runs | Does |
|---|---|---|
| `api` | On request | Every change in section 5 |
| `sweep` | Every minute | Late orders, boards that went quiet |
| `nightly` | 02:00 Johannesburg time | Daily totals, unpaid list, clean-up check |

Keeping every change in one `api` function means the board's signal each minute should also keep it warm, so the first order after a quiet spell is less likely to be slow.

## 3. Main decisions

| # | Decision | Why | Turned down |
|---|---|---|---|
| A1 | New Firebase project in Johannesburg (`africa-south1`) | A database's location cannot be changed later. A new project also lets strict rules start on day one, without breaking the old app | Hardening `order-sys-ba469` in place |
| A2 | Only the server writes | Prices, order numbers, stock and history must change together or not at all | Repeating all that logic in database rules |
| A3 | Customers never sign in. A long random link is their key | Matches the designs, and there is no SMS cost | Anonymous accounts: the link would not open on a second phone |
| A4 | Customer details are kept apart from the order | They can be deleted after 30 days while the order stays 5 years. Kitchen staff never load an address | One order document, edited after 30 days |
| A5 | The menu is one document per shop | A visit costs one read, not one per item | One document per item |
| A6 | One job each minute, not a timer per order | One thing to test and watch | A scheduled task for every order |
| A7 | Today's totals are added up from today's orders. Past days are saved nightly | Nothing to drift out of step | Running counters |
| A8 | Staff permission is a membership record, checked on every request | Removing someone works at once | Roles stored inside the sign-in token, which stay valid until it refreshes |
| A9 | Host the site on Firebase Hosting, not Vercel (owner's decision, 22 December 2026) | Site, rules and functions go out together from one project and one command | Staying on Vercel |
| A10 | Keep Create React App for the pilot | Changing build tools adds risk and helps no customer | Moving to Vite now |

## 4. Data

Money is whole cents. Times are server times. Days are counted in `Africa/Johannesburg`.

| Where | Holds | Who can read it | Removed |
|---|---|---|---|
| `shops/{shopId}` | Name, address, phone, hours, areas with fee and last time, `takingOrders` | Everyone, once open | When the shop leaves |
| `shops/{shopId}/public/menu` | Sections, items, sizes, prices, allergens, sold out | Everyone, once open | With the shop |
| `shops/{shopId}/private/settings` | Plan, why an area is paused, alert settings | Owner, manager | With the shop |
| `shops/{shopId}/members/{uid}` | Role, name, active | The person, owner, manager | When removed, plus [period] |
| `shops/{shopId}/boards/{deviceId}` | When this board last checked in | Shop staff | 7 days |
| `shops/{shopId}/alertPhones/{id}` | Where to send alerts | Server only | When it stops working |
| `shops/{shopId}/days/{date}` | Totals for a finished day | Owner, manager | 5 years |
| `shops/{shopId}/counters/{date}` | Last order number that day | Server only | 7 days |
| `orders/{orderId}` | Items, prices, status, payment, history. **No customer details** | Shop staff | 5 years |
| `contacts/{orderId}` | Name, phone, note for the kitchen | Shop staff | 30 days |
| `deliveries/{orderId}` | Address, directions, who is driving | Owner, manager, driver | 30 days |
| `tracking/{trackId}` | What the customer's order page shows. **No customer details** | Anyone with the exact link | 30 days |
| `orderKeys/{orderId}` | The order's `trackId` and handover code | Server only | 30 days |
| `problems/{id}` | "Something was wrong" reports, with any photo | Shop staff | 30 days, photo included |
| `reports/{id}` | Driver problem reports | Owner, manager | 90 days |
| `links/{code}` | Which shop and place a QR code is for | Server only | With the shop |
| `linkDays/{code_date}` | Scans, menu opens, orders | Owner, manager | [period] |
| `agreements/{id}` | Who accepted which version, and when | Server only | 5 years, lawyer to confirm |
| `dataRequests/{id}` | "My details" requests | BitePilot only | [period] |
| `limits/{hash}` | Counts that stop fake orders | Server only | 1 day |

`orders`, `contacts`, `deliveries`, `problems` and `reports` each carry a `shopId`, and access is checked against it.

### An order

```js
{
  shopId: "mornee", number: 14, day: "2026-12-22",
  status: "preparing",            // section 6
  version: 3,                     // goes up on every change
  how: "collect",                 // or "delivery"
  lines: [{ itemId, name, size, unitCents, qty, lineCents, ifOut: "contact" }],  // or "swap", "leave_out"
  changes: [],                    // what was swapped or left out, by whom, when
  dueCents: 17000,                // total after changes. totalCents never changes
  foodCents: 17000, feeCents: 0, totalCents: 17000,
  payment: { status: "not_paid", method: null, by: null, at: null },
  history: [{ status: "new", at, by: "customer" }],
  linkCode, open: true,
  checkAt                         // when sweep must look at it next
}
```

The `trackId` is **not** on the order. Drivers can read orders, and the tracking record shows the handover code.

Names and prices are copied in when the order is placed. A later menu change never alters an old order or its receipt.

### Two consequences of the 30 days

- **Deletion is not to the minute.** Firestore normally removes expired records within a day of the date, without a guarantee. They are set to expire after 29 days, and screens hide anything past its date.
- **Backups still hold removed details** until the backup itself expires. Backups are kept 14 days, so the last copy goes around day 45. The privacy policy must say this. It does not yet.

## 5. Changes the server accepts

Every request is checked for shape, for permission, and against the current record. A request with a key that was already used returns the first result and does nothing new.

| Request | Who | Notes |
|---|---|---|
| `POST /orders` | Anyone | Section 7 |
| `POST /orders/{trackId}/note` | Link holder | Only while new or preparing |
| `POST /orders/{trackId}/cancel` | Link holder | Only while new |
| `POST /orders/{trackId}/problem` | Link holder | Up to 24 hours after handover. One open report per order |
| `POST /scans` | Anyone | Counts a QR code, never the person |
| `POST /data-requests` | Anyone | See, correct, delete or object |
| `POST /shops/{id}/orders/{id}/move` | Kitchen and up | Sends the status it saw, so two staff cannot both move it |
| `POST /shops/{id}/orders/{id}/undo` | Same person, within 10 seconds | The screen offers it for 5 |
| `POST /shops/{id}/orders/{id}/change` | Kitchen and up | Leaves out or swaps one item. Section 7a |
| `POST /shops/{id}/orders/{id}/delivered` | Driver and up | Needs the 4-digit code, or "no code" with a reason |
| `POST /shops/{id}/problems/{id}/reply` | Manager and up | Replacement, money back or an explanation |
| `POST /shops/{id}/orders/{id}/pay` | Kitchen and up | Cash, card or transfer. A record, not proof of payment |
| `POST /shops/{id}/orders/{id}/cannot-deliver` | Driver and up | Alerts the owner at once |
| `POST /shops/{id}/signal` | Order board | Every minute |
| `POST /shops/{id}/sold-out` | Kitchen and up | One item, on or off |
| `PUT /shops/{id}/menu` | Manager and up | Refused if someone else saved first |
| `PUT /shops/{id}` and `/areas` | Manager and up | Kitchen can only stop or restart new orders |
| `POST /shops/{id}/open` | Owner | Needs a menu, the agreement and one test order |
| `POST /shops/{id}/members`, `DELETE .../{uid}` | Owner | The last owner cannot be removed |
| `POST /invites/{id}/accept` | Invited person | The signed-in email must match and be verified |

**Errors** use one form: `{ code, message, details }`. The codes that have their own screens are `MENU_CHANGED`, `SHOP_CLOSED`, `AREA_CLOSED`, `ORDER_MOVED`, `WRONG_CODE` and `TOO_MANY_ORDERS`.

## 6. Order steps

```mermaid
stateDiagram-v2
  [*] --> new
  new --> preparing
  preparing --> ready
  ready --> collected: collect
  ready --> on_the_way: delivery
  on_the_way --> delivered
  on_the_way --> ready: cannot deliver
  new --> cancelled
  preparing --> cancelled
  ready --> cancelled
  collected --> [*]
  delivered --> [*]
  cancelled --> [*]
```

- One step at a time. Today's [orders.js](../../src/domain/orders.js) allows skipping, for example from Pending straight to Completed. That must change.
- Payment is separate and can be recorded at any step, or after handover.
- "Cannot deliver" returns the order to Ready with a flag. The owner then tries again or cancels. The designs did not say what happens next, so this fills that gap.

## 7. Placing an order

1. The phone creates a random order key and saves it before sending. Retries reuse it.
2. It sends item IDs, sizes, quantities, collect or deliver, name, phone, address and **the total the customer saw**. It never sends prices as fact.
3. In one database transaction, the server:
   - returns the existing order if the key was already used;
   - checks that the shop is open, taking orders, and has had a board signal in the last 5 minutes;
   - works out prices from the current menu, and the fee and last time from the area;
   - stops with `MENU_CHANGED` and the differences if the total is not what the customer saw;
   - takes the next order number for the day;
   - writes the order, contact, delivery and tracking records together.
4. The phone opens `/o/{trackId}` and listens to that one record.

If the reply is lost, the phone sends the same key again and gets the same order. If it cannot reach the server, the screen says the order was **not sent**.

**Fake orders.** With no sign-in, someone could flood a kitchen. Limits apply per phone number (3 open orders per shop) and per network address. The network limit must be generous, because many people on one mobile network can share an address. Staff can also stop new orders with one tap. Firebase App Check starts in watch-only mode and is enforced if abuse appears. It would need a line in the privacy policy.

## 7a. Four additions from other delivery apps

These are specified here because the canvas does not show them yet. Follow the look of the nearest existing screen, named in brackets.

### If something runs out

- **Customer** (Your order): each item has "If it runs out", with "Contact me", "Swap it" and "Leave it out". "Contact me" is chosen to start with.
- **Kitchen** (Ticket): each item has "Ran out". It shows the customer's choice, then "Leave it out" or "Swap" with the shop's available items.
- The server works out `dueCents` again and adds to `changes`. The first items and total stay as they were.
- **A swap never costs the customer more.** If the new item is dearer, the lower price is charged. A higher price needs a new order from the customer.
- If the order was already paid, both sides see how much the shop owes back until staff record it as repaid.
- Leaving out the last item means cancelling, with the reason "We ran out".
- The customer's page shows what changed and the new total.
- Allowed only while new or preparing. Marking an item sold out does not change open orders by itself.

### Handover code

- The server makes 4 random digits for each delivery. The customer sees them on their order page, only while it is on the way, with "Only give this code when you have your food."
- The driver enters the code to finish (Driving). Five wrong tries lock it, and the driver then uses "Customer has no code".
- "Customer has no code" asks for a reason and is marked for the owner. It never blocks the driver from leaving.
- The code never appears in an order, a log or a message to staff.

### Something was wrong

- For 24 hours after handover, the order page offers "Something was wrong" (Receipt). The customer ticks the items, picks Missing, Wrong item or Not good, and can add a note and one photo.
- The photo goes through the server, is limited to 2 MB, and only that shop's staff can see it.
- The owner is alerted and replies with Replacement, Money back or an explanation. BitePilot records the answer. The shop pays the customer, because BitePilot never holds money.
- This is separate from ratings, and a report is never public.

### Check before Ready

- On orders with three or more items, "Ready" opens a tick list of the items (Ticket). All must be ticked. Who checked is saved in the history.
- Smaller orders keep one tap.

## 8. Who can read what

Rules deny everything first. All writes from browsers are refused.

```
function role(shopId) {
  let m = get(/databases/$(database)/documents/shops/$(shopId)/members/$(request.auth.uid));
  return m.data.active ? m.data.role : "none";
}
match /tracking/{id}   { allow get: if true; allow list: if false; }
match /orders/{id}     { allow read: if request.auth != null
                           && role(resource.data.shopId) in ["owner","manager","kitchen","driver"]; }
match /deliveries/{id} { allow read: if request.auth != null
                           && role(resource.data.shopId) in ["owner","manager","driver"]; }
```

- `trackId` is 128 random bits, so it cannot be guessed, and tracking records cannot be listed.
- The order link can be forwarded, so its record holds no name, phone or address. The page shows the address from the customer's own phone. Someone who was sent the link does not see it.
- **Rules cannot hide one field**, so anything with a different audience needs its own document. That is why `private/settings`, `contacts` and `deliveries` exist.
- Photos: managers upload to their own shop's folder, images only, 2 MB at most, shrunk on the phone first.

**Tests before anything goes live:** each role, a member of another shop, a removed member and a stranger, against every collection.

## 9. Alerts

| When | What happens | Where it runs |
|---|---|---|
| New order | Sound and orange label | Order board |
| 2 minutes, not started | Louder | Order board |
| 5 minutes, not started | Alert to the owner's phone | `sweep` |
| No board signal for 5 minutes while open | Orders pause, owner alerted | `POST /orders` refuses straight away. `sweep` updates the shop page |
| Board comes back | Orders resume, unless a person stopped them | `signal` |
| Driver cannot deliver | Alert to the owner's phone | `api`, at once |
| "Something was wrong" sent | Alert to the owner's phone | `api`, at once |
| Ready | Staff open a prepared WhatsApp message and send it | Staff phone or tablet |

Opening hours and an area's last delivery time need no job. They are worked out from the clock whenever they are shown or checked.

**Limit on iPhones.** Web alerts only work after the owner adds BitePilot to the Home Screen (iOS 16.4 or newer). Setup must walk them through it and send a test alert. A shop with no working alert phone sees a warning on Today. If alerts prove unreliable in the pilot, add SMS for this one case.

**Browsers need one tap before they can play sound.** The board asks for it when it opens, and shows "Sound off" until then.

## 10. Code layout

```
src/domain/          prices, steps, hours, areas, totals: pure code with tests
src/features/        customer/  board/  owner/  driver/  legal/
src/app/             routes, sign-in, shop loading
functions/src/       api/  sweep.js  nightly.js
firestore.rules  storage.rules  firestore.indexes.json  firebase.json
tests/rules/
```

- `src/domain` is the single copy. The functions build bundles it with esbuild, so phone and server always price an order the same way.
- Owner and board code loads only for staff, so a customer on mobile data downloads less.
- New screens sit beside the old views. Old views, `AdminAuthWrapper`, `StoreController`'s built-in shops, `toLegacyRows` and `backend/` are removed at the switch.
- QR images are made in the app. Today they come from `api.qrserver.com`, an outside service.

## 11. Links, environments and running it

**Hosting.** The site goes on Firebase Hosting in the new project. Every address serves the app, so a refreshed order link works. Phones call the Johannesburg function directly rather than through Hosting, because Hosting support for that region is not confirmed. The function therefore accepts browser requests only from BitePilot's own addresses.

**Links that must keep working.** The print screen puts `bpclient.vercel.app/store/{id}` in its QR code, and Firebase cannot answer for a `vercel.app` address. **Do not delete the Vercel project.** After the switch it holds one small file that sends every visit to the same path on the new address. Keep it for as long as old printed codes are in use. On the new site, `/store/{id}` and `/menu/{id}` lead to the right shop: 4 to Mornee Grills, 1 to Sweet n Lovely.

**Use your own domain before printing anything new.** Printed codes then survive any later change of host. New addresses are `/s/{shop}`, `/q/{code}`, `/o/{trackId}`, `/board`, `/manage` and `/legal/...`.

**Environments.** Local emulators with two made-up shops, one test project, one live project. The test project never holds real customer details.

**Releases.** Tests, rules tests and build must pass. Try each release on a Firebase preview address first. Deploy functions first, then rules, then the site, so an open older page keeps working. `npm run deploy` runs this release script (`scripts/deploy.sh`); it no longer publishes to GitHub Pages. Functions accept the previous version's requests for one release.

**Backups.** Daily, kept 14 days. Restore one into the test project before the pilot, then delete that copy.

**Watch.** Failed orders, slow orders (over 3 seconds), `sweep` not running for 5 minutes, and spending. Logs carry order IDs, never names, phones, addresses or link IDs.

**Cost, estimated and not measured.** A shop with 60 orders, 150 visitors and two boards uses roughly 3,500 reads and 2,000 writes a day. `sweep` adds a few thousand reads for all shops together. Firestore's free daily allowance is 50,000 reads and 20,000 writes, so writes run out first, at around 9 such shops. Hosting includes 10 GB of downloads a month. At an assumed 0.5 MB for each first visit, that is about 20,000 first visits, and photos are counted separately under Storage. Functions and automatic deletion need the pay-as-you-go plan even when usage is free. Set a budget alert on day one. An alert warns; it does not stop spending.

## 12. Changes to earlier plans and to the designs

**Engineering plan**

| Ticket | Change |
|---|---|
| BP-110 | `firebase.json` also covers Hosting. New project, not the old one's rules as the baseline. Still export the old rules, to see how exposed current data is |
| BP-121 | Dropped. Customers have a private link, not an account |
| BP-122, BP-131 | Rules only control reading. The server enforces the steps |
| BP-141 | Dropped. Old orders are exported to a file, not converted |

**Designs**

- **My details** says "We send a code to check it is you". The pilot has no SMS, so change it to "We will contact you on this number to check it is you."
- **Four new features** in section 7a need screens.
- **Privacy policy** must mention backups, problem reports with photos, and that alerts and sign-in use Google.
- **Undo** after "Ready" is safe only because the WhatsApp message is sent by a person, not automatically.
- **Driver.** In the pilot the driver signs in as staff. Team needs a Driver role, which the design does not show.

## 13. Build order

Each step ends in something that works in the emulators. Nothing touches live data until step 8.

| Step | Build | Done when |
|---|---|---|
| 1 | Emulators, two made-up shops, automatic tests, shared `src/domain` | One command starts everything, tests pass |
| 2 | `POST /orders`, `move`, `undo`, `pay`, `change`, and the rules | 20 orders at once get 20 different numbers. A repeated key makes one order. A swap never raises the amount due. The rules tests pass |
| 3 | Customer screens: menu to receipt, "if it runs out", "something was wrong" | A full order works on a phone, including changed prices and a lost connection |
| 4 | Sign-in, team, order board, "Ran out", check before Ready, replies to problems | Two boards stay in step. A removed person loses access at once |
| 5 | Setup, menu, Today, QR codes | A new shop can open without your help |
| 6 | `sweep`, phone alerts, `nightly` | Alerts reach a real Android phone and a real iPhone |
| 7 | Delivery areas, fee, driver screens, handover code, reports | A closed area cannot be ordered to, even with an old page open. A driver cannot read the code from any record |
| 8 | Legal pages, My details, backup restore, then switch one shop | Lawyer has approved the wording. One shop runs a full day |

**Switching over.** Set up the shop in the new project and check its menu with the owner. Switch after closing time. The old version stays on Vercel, unchanged, until the first shop has run a full day. Only then does Vercel start forwarding. If it goes wrong before that, the shop goes back to the old address. Orders taken on the new version stay in the new project and are exported for the shop. Export the old orders, close the old project to all browsers, and delete its customer details once the shops agree.

## 14. Decisions for you

| # | Question | If you do not mind |
|---|---|---|
| Q1 | Are Mornee Grills or Sweet n Lovely taking real orders on the current app? | Treat both as live |
| Q2 | May we start a new Firebase project in Johannesburg, on the pay-as-you-go plan? | Yes. You create it, because it needs your billing card |
| Q3 | Does the first pilot shop deliver? | Build collect first. Step 7 can follow after the shop has started |
| Q4 | Which domain will BitePilot use? | Use the free `web.app` address for testing. Choose a domain before printing new QR codes |

Steps 1 to 5 need none of these answers.

**Do this now, whatever you decide:** open the rules for `order-sys-ba469` in the Firebase console. If they allow anyone to read, customers' names and phone numbers are exposed today. That should not wait for the new version.

## 15. Not yet proven

- How quickly `api` answers from Johannesburg after a quiet spell. Measure in step 2. If slow, keep one copy always running, at a cost.
- Scheduled functions in `africa-south1`. Functions are supported there. Confirm scheduling with a small test in step 1.
- Phone alerts on an owner's real iPhone.
- The size of the new site's first download. Measure in step 3.
- The location, rules, plan and contents of the old Firebase project. Nobody has looked at it for this document.

## Sources

Checked 22 December 2026: [function locations](https://firebase.google.com/docs/functions/locations), [Firestore locations](https://firebase.google.com/docs/firestore/locations), [automatic deletion](https://firebase.google.com/docs/firestore/ttl), [backups](https://firebase.google.com/docs/firestore/backups), [Firestore free allowance](https://firebase.google.com/docs/firestore/quotas), [Firebase pricing](https://firebase.google.com/pricing), [Hosting limits](https://firebase.google.com/docs/hosting/usage-quotas-pricing), [Hosting with functions](https://firebase.google.com/docs/hosting/functions), [web alerts on iPhone](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).
