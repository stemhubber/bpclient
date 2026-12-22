// What an order owes now, and what the shop owes back (sections 4 and 7a).
// Shared by item changes and by cancelling, so both keep dueCents and the
// refund record right. The placed lines and totalCents are never edited.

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

// Units still being made: unchanged units plus swapped-in units.
export function unitsToMake(order) {
  const left = (order?.lines || []).reduce((sum, _, index) => sum + unitsLeft(order, index), 0);
  const swapped = (order?.changes || [])
    .filter((change) => change.action === "swap")
    .reduce((sum, change) => sum + change.qty, 0);
  return left + swapped;
}

// Unchanged units at their price, swapped units at the lower of the two
// prices, left-out units at nothing, plus the fee. A cancelled order owes 0.
export function dueFor(order) {
  if (order.status === "cancelled") return 0;
  const lines = order.lines || [];
  const food = lines.reduce((sum, line, index) => sum + unitsLeft(order, index) * line.unitCents, 0);
  const swaps = (order.changes || [])
    .filter((change) => change.action === "swap")
    .reduce((sum, change) => sum + change.qty * change.chargedUnitCents, 0);
  return food + swaps + (order.feeCents || 0);
}

// Money the shop owes back on a paid order in total. A payment record is
// taken to cover the order's total (section 5: a record, not proof).
export function owedBack(order) {
  if (order.payment?.status !== "paid") return 0;
  return Math.max(0, order.totalCents - dueFor(order));
}

// Money still to give back: owed in total, less what staff recorded as repaid.
export function stillOwed(order) {
  return Math.max(0, owedBack(order) - (order.refund?.repaidCents || 0));
}

// Sets dueCents and the refund record after a change or a cancel. What was
// already repaid is kept, so it is never paid out twice.
export function withMoney(order) {
  const next = { ...order, dueCents: dueFor(order) };
  const owed = owedBack(next);
  if (owed > 0 || order.refund) {
    next.refund = { owedCents: owed, repaidCents: order.refund?.repaidCents || 0 };
  }
  return next;
}
