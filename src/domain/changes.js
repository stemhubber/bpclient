// "If something runs out" (section 7a). Staff leave out or swap units of one
// line. The placed lines and totalCents never change: each change is added
// to `changes`, and `dueCents` is worked out again from them.
import { fail } from "./errors.js";
import { findItem, unitPrice } from "./menu.js";
import { dueFor, owedBack, stillOwed, unitsLeft, unitsToMake, withMoney } from "./due.js";

export { dueFor, owedBack, stillOwed, unitsLeft, unitsToMake };

export const CHANGE_ALLOWED_IN = ["new", "preparing"];
export const RAN_OUT_REASON = "We ran out";

// change = { lineIndex, action: "leave_out" | "swap", qty, swapItemId, swapSizeId }
// Returns a new order. Leaving out the last item cancels it with the reason
// "We ran out".
export function applyChange(order, change, { menu, by, at }) {
  if (!CHANGE_ALLOWED_IN.includes(order.status)) {
    fail("CHANGE_NOT_ALLOWED", "Items can only be changed while the order is new or being prepared.", { status: order.status });
  }
  // A whole number only: the money rules match changes to lines with ===, so
  // a "0" would never be counted and the customer would still pay for it.
  const line = Number.isInteger(change.lineIndex) ? order.lines?.[change.lineIndex] : null;
  if (!line) fail("BAD_REQUEST", "That item is not on this order.");
  const left = unitsLeft(order, change.lineIndex);
  const qty = change.qty ?? left;
  if (!Number.isInteger(qty) || qty < 1 || qty > left) {
    fail("BAD_REQUEST", `Choose between 1 and ${left} of this item.`, { left });
  }

  const entry = { lineIndex: change.lineIndex, action: change.action, qty, by, at };
  if (change.action === "swap") {
    const item = findItem(menu, change.swapItemId);
    const price = unitPrice(item, change.swapSizeId || null);
    if (price.problem) fail("SWAP_NOT_AVAILABLE", "That item cannot be swapped in.", { problem: price.problem });
    if (!Number.isInteger(price.unitCents) || price.unitCents < 0) {
      fail("SWAP_NOT_AVAILABLE", "That item has no price, so it cannot be swapped in.", { problem: "no_price" });
    }
    if (item.id === line.itemId && price.sizeId === line.sizeId) {
      fail("BAD_REQUEST", "Choose a different item to swap in.");
    }
    entry.swapTo = { itemId: item.id, name: item.name, size: price.size, sizeId: price.sizeId, unitCents: price.unitCents };
    // A swap never costs the customer more (section 7a).
    entry.chargedUnitCents = Math.min(line.unitCents, price.unitCents);
  } else if (change.action !== "leave_out") {
    fail("BAD_REQUEST", "Choose to leave the item out or swap it.");
  }

  let next = { ...order, changes: [...(order.changes || []), entry], version: (order.version || 0) + 1 };
  if (unitsToMake(next) === 0) {
    next = {
      ...next,
      status: "cancelled",
      open: false,
      history: [...(order.history || []), { status: "cancelled", at, by, reason: RAN_OUT_REASON }],
    };
  }
  return withMoney(next);
}
