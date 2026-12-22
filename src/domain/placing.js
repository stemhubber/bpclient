// Builds the order record from a quote (section 4, "An order"). Names and
// prices are copied in now, so a later menu change never alters the order.
// Customer details are not part of it: they go in `contacts` and
// `deliveries` (decision A4).
import { dayOf } from "./time.js";

export function createOrder({ shopId, number, quote, nowMs, linkCode = null }) {
  if (!shopId) throw new TypeError("An order needs a shop.");
  if (!Number.isInteger(number) || number < 1) throw new TypeError("An order needs a number from 1 up.");
  return {
    shopId,
    number,
    day: dayOf(nowMs),
    status: "new",
    version: 1,
    how: quote.how,
    area: quote.area || null,
    lines: quote.lines,
    changes: [],
    dueCents: quote.totalCents,
    foodCents: quote.foodCents,
    feeCents: quote.feeCents,
    totalCents: quote.totalCents,
    payment: { status: "not_paid", method: null, by: null, at: null },
    history: [{ status: "new", at: nowMs, by: "customer" }],
    linkCode,
    open: true,
    placedAt: nowMs,
  };
}
