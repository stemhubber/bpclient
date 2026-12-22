# Screens

All 86 designs are on one canvas: **[BitePilot screens and flows](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK)**. It is private to the owner. Pick the page from the menu at the top left, then find the screen by its title.

**Reading a design as a Claude session.** With the claude-artifacts connector signed in as the owner, use `list_files` and `read_file` on slug `058cf253-1554-48e5-90b4-9ac902b312ee`. Each screen is `project/<File>.dc.html`. This list matches version `1797936448-0d34`. If you cannot open the canvas, ask the owner. Do not guess a design.

**Steps** are the build steps in section 13 of the [pilot architecture](../03-architecture/pilot-architecture.md). "Section" in the notes means a section of that document. Where a design and the architecture differ, the architecture wins.

**Look.** Figtree font. Ink `#15201A`, secondary text `#4E5B53`, lines `#D6DED8`, background `#F3F6F2`, green `#0E7A3E`, soft green `#E3F2E8`, orange `#FF7A00`, soft orange `#FFEEDC` with `#8A3F00` text, red `#B3261E`. Text contrast at least 4.5 to 1, touch targets at least 44 px, no emoji. Text in `[brackets]` is for the owner to supply.

**Not drawn yet:** the four features in section 7a, and the Driver role on Team.

## Flows

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Flows**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Order flow, start to finish | `Main` | Reference |  |
| Order and payment steps | `FlowStatus` | Reference | Add "cannot deliver" back to Ready. Section 6 |
| Staff sign-in and shop setup | `FlowOwner` | Reference |  |

## Background

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Background**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Working out which shop | `FlowArrive` | Reference |  |
| What the app watches during an order | `FlowWatch` | Reference |  |
| Everything that runs on its own | `Jobs` | Reference |  |
| What shows, and when | `ShowRules` | Reference |  |

## Customer

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Customer**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Find a shop | `Shops` | 3 | Without "Show shops near me" |
| Menu | `Menu` | 3 |  |
| Item with sizes | `Item` | 3 |  |
| Your order | `YourOrder` | 3 | Add "If it runs out". Section 7a |
| Your details | `Details` | 3 | Collect or deliver choice comes in step 7 |
| Order being prepared | `Track` | 3 |  |
| Order ready | `Ready` | 3 |  |
| Receipt | `Receipt` | 3 | Add "Something was wrong". Section 7a |
| Shop is closed | `Closed` | 3 |  |
| Price or stock changed | `Changed` | 3 |  |
| No connection | `NotSent` | 3 |  |
| Number needs fixing | `Invalid` | 3 |  |
| Order cancelled | `CancelledView` | 3 |  |
| Order link not found | `NoLink` | 3 |  |
| Shops near me | `Near` | After the pilot |  |
| At a shop | `ShopHere` | After the pilot |  |
| Location not allowed | `LocationOff` | After the pilot |  |
| Returning customer | `Returning` | After the pilot |  |
| Shop that does not deliver | `CollectOnly` | 3 |  |
| Order with a special | `SpecialOrder` | After the pilot |  |
| Rate the order and the shop | `Rate` | After the pilot |  |
| Rating sent | `RateDone` | After the pilot |  |
| About the shop | `About` | 3 | Without ratings |

## Kitchen

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Kitchen**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Order board | `Board` | 4 |  |
| Board while offline | `BoardOffline` | 4 |  |
| Board on a phone | `BoardPhone` | 4 |  |
| One order, opened | `Ticket` | 4 | Add "Ran out" and the tick list. Section 7a |
| Cancel with a reason | `CancelOrder` | 4 |  |
| What is left | `StockLeft` | After the pilot | The pilot only has sold out on or off |
| Order nobody has started | `Waiting` | 4 |  |
| Set up the counter screen | `CounterSetup` | After the pilot |  |
| Counter screen, for customers | `CounterScreen` | After the pilot |  |
| Counter screen, no orders | `CounterQuiet` | After the pilot |  |

## Delivery

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Delivery**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Start a delivery | `DeliverStart` | 7 | Without location sharing |
| Driver, on the way | `Driving` | 7 | Without the live map. Add the handover code. Section 7a |
| Customer sees the driver | `TrackMap` | Later |  |
| Driver’s signal is lost | `TrackLost` | Later |  |
| Shop without the live map | `TrackNoMap` | 7 | Add the handover code. Section 7a |
| Delivery details, afterwards | `DeliveredInfo` | 7 |  |
| Customer’s delivery receipt | `DeliveredReceipt` | 7 | Add "Something was wrong". Section 7a |
| Where the owner delivers | `Areas` | 7 |  |
| One area, and pausing it | `AreaEdit` | 7 |  |
| Customer in a paused area | `AreaClosed` | 7 |  |
| Driver has to stop | `CannotDeliver` | 7 |  |
| Driver rates the delivery | `DriverRate` | After the pilot |  |
| Customer rates a delivery | `RateDelivery` | After the pilot |  |
| Deliveries (desktop) | `SafetyLog` | After the pilot | The pilot stores the reports; this view comes later |

## Owner

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Owner**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Staff sign-in | `SignIn` | 4 |  |
| Sign-in link sent | `LinkSent` | 4 |  |
| Open a new shop | `Setup` | 5 |  |
| Today (phone) | `TodayPhone` | 5 |  |
| Menu (phone) | `MenuPhone` | 5 |  |
| Edit a menu item | `EditItem` | 5 |  |
| Grow (phone) | `GrowPhone` | 5 | QR codes only |
| New QR code | `NewQr` | 5 |  |
| Upgrade, after trying it | `Upgrade` | After the pilot |  |
| New special | `NewSpecial` | After the pilot |  |
| Do you deliver? | `DeliverySetup` | 7 |  |
| Today (desktop) | `Today` | 5 |  |
| Orders (desktop) | `Orders` | 5 |  |
| Menu (desktop) | `MenuEdit` | 5 |  |
| Shop (desktop) | `Shop` | 5 | Plan and upgrade parts come later |
| Team (desktop) | `Team` | 4 | Add the Driver role. Section 12 |
| Grow (desktop) | `Grow` | 5 | QR codes only |
| Counter QR code (desktop) | `QrDetail` | 5 |  |
| Specials (desktop) | `Specials` | After the pilot |  |
| Ratings (desktop) | `Ratings` | After the pilot |  |
| About page (desktop) | `AboutEdit` | 5 |  |

## Legal

[Open the canvas](https://claude.ai/artifact/1gkiQ2VbrwGHz1iGz9dFTK) and choose **Legal**.

| Screen | File | Step | Notes |
|---|---|---|---|
| Privacy policy | `Privacy` | 8 | Add backups and photos. Section 12 |
| Terms for customers | `Terms` | 8 |  |
| Agreement for shops | `ShopTerms` | 8 |  |
| See or delete my details | `MyData` | 8 | Change the SMS code line. Section 12 |
| When the policy changes | `PolicyChange` | 8 |  |
| Allergies, from the item page | `Allergies` | 3 |  |
| Before the phone asks for location | `AskLocation` | After the pilot |  |
| Driver, first time only | `DriverConsent` | 7 | Location part comes with the live map |
| If details are ever exposed | `Exposed` | 8 |  |
| Every disclaimer, and where it shows | `Disclaimers` | 8 |  |
| What we keep, why, and for how long | `DataKept` | 8 |  |
