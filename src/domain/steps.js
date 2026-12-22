// Order steps (pilot architecture, section 6). One step at a time, never
// skipping. Payment is separate and does not change the step.
import { fail } from "./errors.js";
import { unitsToMake, withMoney } from "./due.js";

export const STATUSES = ["new", "preparing", "ready", "collected", "on_the_way", "delivered", "cancelled"];
export const FINISHED = ["collected", "delivered", "cancelled"];
export const HOW = ["collect", "delivery"];

// Normal forward steps, by how the customer gets the food.
const FORWARD = {
  collect: { new: "preparing", preparing: "ready", ready: "collected" },
  delivery: { new: "preparing", preparing: "ready", ready: "on_the_way", on_the_way: "delivered" },
};
const CANCEL_FROM = ["new", "preparing", "ready"];

// Orders of this many items or more need every item ticked before Ready
// (section 7a, "Check before Ready"). Items are counted by quantity, so two
// burgers and a cola count as three, and left-out items do not count.
export const CHECK_FROM_ITEMS = 3;

export function isFinished(status) {
  return FINISHED.includes(status);
}

// Every step a staff member may move the order to from where it is now.
export function nextSteps(order) {
  if (!HOW.includes(order?.how)) return [];
  const next = [];
  const forward = FORWARD[order.how][order.status];
  if (forward) next.push(forward);
  if (CANCEL_FROM.includes(order.status)) next.push("cancelled");
  return next;
}

export function canMove(order, to) {
  return nextSteps(order).includes(to);
}

export function itemCount(order) {
  return unitsToMake(order);
}

export function needsCheck(order) {
  return itemCount(order) >= CHECK_FROM_ITEMS;
}

function stepped(order, status, entry) {
  return {
    ...order,
    status,
    open: !isFinished(status),
    version: (order.version || 0) + 1,
    history: [...(order.history || []), { status, ...entry }],
  };
}

// Moves an order one step. `seen` is the step the person's screen showed, so
// two staff tapping at once cannot both move it: the second gets ORDER_MOVED.
// Returns a new order; the one passed in is not changed.
export function move(order, { to, seen, by, at, checked = false, reason = null }) {
  if (seen !== order.status) {
    fail("ORDER_MOVED", "Someone else has already moved this order.", { status: order.status, version: order.version });
  }
  if (!canMove(order, to)) {
    fail("STEP_NOT_ALLOWED", `An order cannot go from ${order.status} to ${to}.`, { from: order.status, to });
  }
  if (to === "ready" && needsCheck(order) && !checked) {
    fail("CHECK_NEEDED", "Tick every item before marking the order ready.", { items: itemCount(order) });
  }
  if (to === "cancelled" && !String(reason || "").trim()) {
    fail("REASON_NEEDED", "Give a reason for cancelling.");
  }
  const entry = { at, by };
  if (to === "ready" && needsCheck(order)) entry.checkedBy = by;
  if (to === "cancelled") entry.reason = String(reason).trim().slice(0, 200);
  const next = stepped(order, to, entry);
  // The owner has acted on a failed delivery, so the flag is cleared.
  delete next.cannotDeliver;
  // A cancelled order owes nothing, and a paid one shows what is owed back.
  return to === "cancelled" ? withMoney(next) : next;
}

// The driver cannot deliver: the order goes back to Ready with a flag, and
// the owner tries again or cancels (section 6).
export function cannotDeliver(order, { seen, by, at, reason }) {
  if (seen !== order.status) {
    fail("ORDER_MOVED", "Someone else has already moved this order.", { status: order.status, version: order.version });
  }
  if (order.status !== "on_the_way") {
    fail("STEP_NOT_ALLOWED", "Only an order on the way can be marked as not delivered.", { from: order.status, to: "ready" });
  }
  if (!String(reason || "").trim()) fail("REASON_NEEDED", "Say why the order cannot be delivered.");
  const next = stepped(order, "ready", { at, by, reason: String(reason).trim().slice(0, 200), cannotDeliver: true });
  next.cannotDeliver = true;
  return next;
}

// The customer, holding the order link, may cancel only while it is new.
export function customerCanCancel(order) {
  return order?.status === "new";
}

// The customer may add a note only while it is new or preparing.
export function customerCanAddNote(order) {
  return order?.status === "new" || order?.status === "preparing";
}
