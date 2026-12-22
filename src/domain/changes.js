// "If something runs out" (section 7a). Staff leave out or swap units of one
// line. The placed lines and totalCents never change: each change is added
// to `changes`, and `dueCents` is worked out again from them.
import { fail } from "./errors.js";
import { findItem, unitPrice } from "./menu.js";

export const CHANGE_ALLOWED_IN = ["new", "preparing"];
export const RAN_OUT_REASON = "We ran out";

function unitsChanged(order, lineIndex) {
  return (order.changes || [])
    .filter((change) => change.lineIndex === lineIndex)
    .reduce((sum, change) => sum + change.qty, 0);
}

// Units of a line still as the customer ordered them.
export function unitsLeft(order, lineIndex) {
  const line = order.lines?.[lineIndex];
  return line ? line.qty - unitsChanged(order, lineIndex) : 0;
}

// What the customer owes now: unchanged units at their price, swapped units
// at the lower of the two prices, left-out units at nothing, plus the fee.
export function dueFor(order) {
  if (order.status === "cancelled") return 0;
  const lines = order.lines || [];
  const food = lines.reduce((sum, line, index) => sum + unitsLeft(order, index) * line.unitCents, 0);
  const swaps = (order.changes || [])
    .filter((change) => change.action === "swap")
    .reduce((sum, change) => sum + change.qty * change.chargedUnitCents, 0);
  return food + swaps + (order.feeCents || 0);
}

// Money the shop owes back on a paid order, until staff record it as repaid.
// A payment record is taken to cover the order's total (section 5: a record,
// not proof).
export function owedBack(order) {
  if (order.payment?.status !== "paid") return 0;
  return Math.max(0, order.totalCents - dueFor(order));
}

function anythingLeft(order) {
  const left = (order.lines || []).some((_, index) => unitsLeft(order, index) > 0);
  const swapped = (order.changes || []).some((change) => change.action === "swap");
  return left || swapped;
}

// change = { lineIndex, action: "leave_out" | "swap", qty, swapItemId, swapSizeId }
// Returns a new order. Leaving out the last item cancels it with the reason
// "We ran out".
export function applyChange(order, change, { menu, by, at }) {
  if (!CHANGE_ALLOWED_IN.includes(order.status)) {
    fail("CHANGE_NOT_ALLOWED", "Items can only be changed while the order is new or being prepared.", { status: order.status });
  }
  const line = order.lines?.[change.lineIndex];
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
  if (!anythingLeft(next)) {
    next = {
      ...next,
      status: "cancelled",
      open: false,
      history: [...(order.history || []), { status: "cancelled", at, by, reason: RAN_OUT_REASON }],
    };
  }
  next.dueCents = dueFor(next);
  const owed = owedBack(next);
  if (owed > 0) next.refund = { owedCents: owed, repaidAt: null, repaidBy: null };
  return next;
}
