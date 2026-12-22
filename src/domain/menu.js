// The menu is one document per shop (decision A5), and prices come only from
// it: the phone sends item IDs, sizes and quantities, never prices as fact
// (section 7).
//
// menu = { version, sections: [{ id, name, items: [
//   { id, name, priceCents, sizes: [{ id, name, priceCents }], allergens: [], soldOut: false }
// ] }] }
// An item with sizes takes its price from the chosen size.
import { fail } from "./errors.js";
import { deliveryFee } from "./areas.js";

export const IF_OUT = ["contact", "swap", "leave_out"];
export const MAX_QTY = 20;
export const MAX_LINES = 30;

export function findItem(menu, itemId) {
  for (const section of menu?.sections || []) {
    const item = (section.items || []).find((candidate) => candidate.id === itemId);
    if (item) return item;
  }
  return null;
}

// The price of one unit of an item in a size, or a problem name.
export function unitPrice(item, sizeId) {
  if (!item) return { problem: "gone" };
  if (item.soldOut) return { problem: "sold_out" };
  const sizes = item.sizes || [];
  if (sizes.length === 0) {
    if (sizeId) return { problem: "size_gone" };
    return { unitCents: item.priceCents, size: null, sizeId: null };
  }
  const size = sizes.find((candidate) => candidate.id === sizeId);
  if (!size) return { problem: sizeId ? "size_gone" : "size_needed" };
  if (size.soldOut) return { problem: "sold_out" };
  return { unitCents: size.priceCents, size: size.name, sizeId: size.id };
}

function checkRequestLine(line, index) {
  if (!line || typeof line.itemId !== "string" || !line.itemId) {
    fail("BAD_REQUEST", `Item ${index + 1} has no item ID.`);
  }
  if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > MAX_QTY) {
    fail("BAD_REQUEST", `Choose between 1 and ${MAX_QTY} of each item.`, { index });
  }
  if (line.ifOut != null && !IF_OUT.includes(line.ifOut)) {
    fail("BAD_REQUEST", "Choose what to do if an item runs out.", { index });
  }
}

// The limit is per item and size, however many lines it is split over.
function checkTotals(requested) {
  const totals = new Map();
  requested.forEach((line, index) => {
    const key = `${line.itemId}|${line.sizeId || ""}`;
    const total = (totals.get(key) || 0) + line.qty;
    if (total > MAX_QTY) fail("BAD_REQUEST", `Choose between 1 and ${MAX_QTY} of each item.`, { index });
    totals.set(key, total);
  });
}

// Prices the requested lines from the current menu. Stops with MENU_CHANGED,
// listing every problem, if an item is gone, sold out or has lost its size.
export function priceLines(menu, requested) {
  if (!Array.isArray(requested) || requested.length === 0) fail("BAD_REQUEST", "The order has no items.");
  if (requested.length > MAX_LINES) fail("BAD_REQUEST", `An order can have at most ${MAX_LINES} different items.`);
  requested.forEach(checkRequestLine);
  checkTotals(requested);

  const problems = [];
  const lines = requested.map((line, index) => {
    const item = findItem(menu, line.itemId);
    const price = unitPrice(item, line.sizeId || null);
    if (price.problem) {
      problems.push({ index, itemId: line.itemId, sizeId: line.sizeId || null, problem: price.problem });
      return null;
    }
    if (!Number.isInteger(price.unitCents) || price.unitCents < 0) {
      problems.push({ index, itemId: line.itemId, sizeId: line.sizeId || null, problem: "no_price" });
      return null;
    }
    return {
      itemId: item.id,
      name: item.name,
      size: price.size,
      sizeId: price.sizeId,
      unitCents: price.unitCents,
      qty: line.qty,
      lineCents: price.unitCents * line.qty,
      ifOut: line.ifOut || "contact",
    };
  });
  if (problems.length > 0) {
    fail("MENU_CHANGED", "Something on the menu changed since you chose it.", { problems });
  }
  return lines;
}

// Works out the whole order from the shop's own data: food, fee and total.
// `seenTotalCents` is the total the customer's screen showed; if it differs,
// the order stops with MENU_CHANGED and the current prices.
export function quoteOrder({ shop, menu, request, nowMs }) {
  const { feeCents, area } = deliveryFee(shop, request, nowMs);
  const lines = priceLines(menu, request.lines);
  const foodCents = lines.reduce((sum, line) => sum + line.lineCents, 0);
  const totalCents = foodCents + feeCents;
  if (request.seenTotalCents !== totalCents) {
    fail("MENU_CHANGED", "The price changed since you chose your items.", {
      seenTotalCents: request.seenTotalCents ?? null,
      totalCents,
      feeCents,
      lines: lines.map(({ itemId, sizeId, unitCents, qty, lineCents }) => ({ itemId, sizeId, unitCents, qty, lineCents })),
    });
  }
  return { how: request.how, area, lines, foodCents, feeCents, totalCents };
}
