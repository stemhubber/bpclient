import { priceLines, quoteOrder, unitPrice, findItem } from "./menu";
import { applyChange, dueFor, owedBack, stillOwed, unitsLeft, RAN_OUT_REASON } from "./changes";
import { move, needsCheck } from "./steps";
import { createOrder } from "./placing";

const jhb = (text) => Date.parse(`${text}:00+02:00`);
const NOW = jhb("2026-12-22T12:00");

// The error `run` throws. Fails the test if it throws nothing.
function thrownBy(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("Expected an error, but nothing was thrown.");
}

export const menu = {
  version: 3,
  sections: [
    {
      id: "mains",
      name: "Mains",
      items: [
        { id: "kota", name: "Kota", priceCents: 3500, sizes: [], allergens: ["gluten"], soldOut: false },
        {
          id: "wings",
          name: "Wings",
          sizes: [
            { id: "six", name: "6 pieces", priceCents: 6000 },
            { id: "twelve", name: "12 pieces", priceCents: 11000 },
          ],
          allergens: [],
          soldOut: false,
        },
        { id: "ribs", name: "Ribs", priceCents: 9500, sizes: [], allergens: [], soldOut: true },
      ],
    },
    {
      id: "sides",
      name: "Sides",
      items: [
        { id: "chips", name: "Chips", priceCents: 1250, sizes: [], allergens: [], soldOut: false },
        { id: "pap", name: "Pap", priceCents: 1000, sizes: [], allergens: [], soldOut: false },
        { id: "salad", name: "Salad", priceCents: 4500, sizes: [], allergens: [], soldOut: false },
      ],
    },
  ],
};

const shop = {
  takingOrders: true,
  hours: { tue: [{ open: "08:00", close: "21:00" }] },
  areas: [{ id: "centre", name: "Town centre", feeCents: 1500, lastTime: "20:30", paused: false }],
};

describe("prices from the menu", () => {
  test("an item without sizes uses its own price", () => {
    expect(unitPrice(findItem(menu, "kota"), null)).toEqual({ unitCents: 3500, size: null, sizeId: null });
  });

  test("an item with sizes takes the size's price and needs a size", () => {
    expect(unitPrice(findItem(menu, "wings"), "twelve")).toEqual({ unitCents: 11000, size: "12 pieces", sizeId: "twelve" });
    expect(unitPrice(findItem(menu, "wings"), null)).toEqual({ problem: "size_needed" });
    expect(unitPrice(findItem(menu, "wings"), "twenty")).toEqual({ problem: "size_gone" });
    expect(unitPrice(findItem(menu, "kota"), "large")).toEqual({ problem: "size_gone" });
  });

  test("lines get names and prices copied in", () => {
    const lines = priceLines(menu, [
      { itemId: "kota", qty: 2 },
      { itemId: "wings", sizeId: "six", qty: 1, ifOut: "swap" },
    ]);
    expect(lines).toEqual([
      { itemId: "kota", name: "Kota", size: null, sizeId: null, unitCents: 3500, qty: 2, lineCents: 7000, ifOut: "contact" },
      { itemId: "wings", name: "Wings", size: "6 pieces", sizeId: "six", unitCents: 6000, qty: 1, lineCents: 6000, ifOut: "swap" },
    ]);
  });

  test("gone, sold out and missing sizes stop with MENU_CHANGED, listing each", () => {
    const error = thrownBy(() =>
      priceLines(menu, [{ itemId: "ribs", qty: 1 }, { itemId: "nothing", qty: 1 }, { itemId: "wings", qty: 1 }, { itemId: "kota", qty: 1 }])
    );
    expect(error.code).toBe("MENU_CHANGED");
    expect(error.details.problems.map((p) => p.problem)).toEqual(["sold_out", "gone", "size_needed"]);
  });

  test("an item with no usable price stops with MENU_CHANGED", () => {
    const unpriced = { sections: [{ id: "s", name: "S", items: [{ id: "free", name: "Free", priceCents: null, sizes: [], soldOut: false }] }] };
    const error = thrownBy(() => priceLines(unpriced, [{ itemId: "free", qty: 1 }]));
    expect(error.code).toBe("MENU_CHANGED");
    expect(error.details.problems).toEqual([{ index: 0, itemId: "free", sizeId: null, problem: "no_price" }]);
  });

  test("the limit of 20 is per item and size, however many lines it is split over", () => {
    const kotas = (qty) => ({ itemId: "kota", qty });
    expect(priceLines(menu, [kotas(15), kotas(5)])).toHaveLength(2);
    expect(() => priceLines(menu, [kotas(15), kotas(6)])).toThrow(expect.objectContaining({ code: "BAD_REQUEST", details: { index: 1 } }));
    expect(() => priceLines(menu, Array.from({ length: 30 }, () => kotas(20)))).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    // Different sizes are different items.
    expect(priceLines(menu, [{ itemId: "wings", sizeId: "six", qty: 20 }, { itemId: "wings", sizeId: "twelve", qty: 20 }])).toHaveLength(2);
  });

  test("bad quantities and choices are refused", () => {
    [0, 21, 1.5, "2"].forEach((qty) => {
      expect(() => priceLines(menu, [{ itemId: "kota", qty }])).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    });
    expect(() => priceLines(menu, [{ itemId: "kota", qty: 1, ifOut: "panic" }])).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    expect(() => priceLines(menu, [])).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    expect(() => priceLines(menu, [{ qty: 1 }])).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
  });
});

describe("quoting an order", () => {
  const request = { how: "delivery", areaId: "centre", lines: [{ itemId: "kota", qty: 2 }, { itemId: "chips", qty: 1 }], seenTotalCents: 9750 };

  test("food, fee and total come from the shop's own data", () => {
    expect(quoteOrder({ shop, menu, request, nowMs: NOW })).toMatchObject({ foodCents: 8250, feeCents: 1500, totalCents: 9750 });
  });

  test("a total the customer did not see stops with MENU_CHANGED and the current prices", () => {
    const error = thrownBy(() => quoteOrder({ shop, menu, request: { ...request, seenTotalCents: 9000 }, nowMs: NOW }));
    expect(error.code).toBe("MENU_CHANGED");
    expect(error.details).toMatchObject({ seenTotalCents: 9000, totalCents: 9750, feeCents: 1500 });
    expect(error.details.lines[0]).toEqual({ itemId: "kota", sizeId: null, unitCents: 3500, qty: 2, lineCents: 7000 });
  });

  test("a closed shop refuses", () => {
    expect(() => quoteOrder({ shop: { ...shop, takingOrders: false }, menu, request, nowMs: NOW }))
      .toThrow(expect.objectContaining({ code: "SHOP_CLOSED" }));
  });
});

describe("if something runs out", () => {
  const place = (lines, extra = {}) => {
    const quote = quoteOrder({ shop, menu, request: { how: "collect", lines, seenTotalCents: priceLines(menu, lines).reduce((s, l) => s + l.lineCents, 0) }, nowMs: NOW });
    return { ...createOrder({ shopId: "sample-grill", number: 7, quote, nowMs: NOW }), ...extra };
  };
  const who = { menu, by: "staff-1", at: NOW + 60000 };

  test("a new order owes its total and keeps it", () => {
    const order = place([{ itemId: "kota", qty: 2 }]);
    expect(order).toMatchObject({ status: "new", day: "2026-12-22", dueCents: 7000, totalCents: 7000, changes: [], version: 1 });
  });

  test("leaving out units lowers dueCents; the lines and totalCents never change", () => {
    const order = place([{ itemId: "kota", qty: 2 }, { itemId: "chips", qty: 1 }]);
    const after = applyChange(order, { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    expect(after.dueCents).toBe(4750);
    expect(after.totalCents).toBe(8250);
    expect(after.lines).toEqual(order.lines);
    expect(after.changes).toEqual([{ lineIndex: 0, action: "leave_out", qty: 1, by: "staff-1", at: NOW + 60000 }]);
    expect(after.version).toBe(2);
    expect(unitsLeft(after, 0)).toBe(1);
  });

  test("a swap to something cheaper charges the cheaper price", () => {
    const order = place([{ itemId: "kota", qty: 1 }]);
    const after = applyChange(order, { lineIndex: 0, action: "swap", swapItemId: "pap" }, who);
    expect(after.dueCents).toBe(1000);
    expect(after.changes[0]).toMatchObject({ swapTo: { itemId: "pap", name: "Pap", unitCents: 1000 }, chargedUnitCents: 1000 });
  });

  test("a swap to something dearer never raises dueCents", () => {
    const order = place([{ itemId: "chips", qty: 2 }]);
    const after = applyChange(order, { lineIndex: 0, action: "swap", qty: 2, swapItemId: "salad" }, who);
    expect(after.dueCents).toBe(2500);
    expect(after.dueCents).toBeLessThanOrEqual(order.dueCents);
    expect(after.changes[0].chargedUnitCents).toBe(1250);
  });

  test("no sequence of swaps can raise dueCents", () => {
    let order = place([{ itemId: "pap", qty: 3 }, { itemId: "chips", qty: 1 }]);
    const start = order.dueCents;
    order = applyChange(order, { lineIndex: 0, action: "swap", qty: 1, swapItemId: "wings", swapSizeId: "twelve" }, who);
    order = applyChange(order, { lineIndex: 0, action: "swap", qty: 1, swapItemId: "salad" }, who);
    order = applyChange(order, { lineIndex: 1, action: "swap", qty: 1, swapItemId: "kota" }, who);
    expect(order.dueCents).toBe(start);
    expect(dueFor(order)).toBe(start);
  });

  test("swapping in a sold-out item, or the same item, is refused", () => {
    const order = place([{ itemId: "kota", qty: 1 }]);
    expect(() => applyChange(order, { lineIndex: 0, action: "swap", swapItemId: "ribs" }, who))
      .toThrow(expect.objectContaining({ code: "SWAP_NOT_AVAILABLE" }));
    expect(() => applyChange(order, { lineIndex: 0, action: "swap", swapItemId: "kota" }, who))
      .toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
  });

  test("more units than are left, or a missing line, are refused", () => {
    const order = place([{ itemId: "kota", qty: 2 }]);
    const once = applyChange(order, { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    expect(() => applyChange(once, { lineIndex: 0, action: "leave_out", qty: 2 }, who)).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    expect(() => applyChange(once, { lineIndex: 5, action: "leave_out" }, who)).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    expect(() => applyChange(once, { lineIndex: 0, action: "shrug" }, who)).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
  });

  test("a line number that is not a whole number is refused, so the change is always counted", () => {
    const order = place([{ itemId: "kota", qty: 2 }]);
    for (const lineIndex of ["0", 0.5, null, undefined]) {
      expect(() => applyChange(order, { lineIndex, action: "leave_out", qty: 2 }, who)).toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
    }
    expect(applyChange(order, { lineIndex: 0, action: "leave_out", qty: 1 }, who).dueCents).toBe(3500);
  });

  test("leaving out the last item cancels the order with the reason 'We ran out'", () => {
    const order = place([{ itemId: "kota", qty: 1 }]);
    const after = applyChange(order, { lineIndex: 0, action: "leave_out" }, who);
    expect(after.status).toBe("cancelled");
    expect(after.open).toBe(false);
    expect(after.dueCents).toBe(0);
    expect(after.history.at(-1)).toMatchObject({ status: "cancelled", reason: RAN_OUT_REASON });
  });

  test("changes are allowed only while new or preparing", () => {
    ["ready", "collected", "on_the_way", "delivered", "cancelled"].forEach((status) => {
      const order = place([{ itemId: "kota", qty: 2 }], { status });
      expect(() => applyChange(order, { lineIndex: 0, action: "leave_out", qty: 1 }, who))
        .toThrow(expect.objectContaining({ code: "CHANGE_NOT_ALLOWED" }));
    });
    const preparing = place([{ itemId: "kota", qty: 2 }], { status: "preparing" });
    expect(applyChange(preparing, { lineIndex: 0, action: "leave_out", qty: 1 }, who).dueCents).toBe(3500);
  });

  test("on a paid order, the shop owes back the difference", () => {
    const paid = place([{ itemId: "kota", qty: 2 }], { payment: { status: "paid", method: "cash", by: "staff-1", at: NOW } });
    const after = applyChange(paid, { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    expect(owedBack(after)).toBe(3500);
    expect(after.refund).toEqual({ owedCents: 3500, repaidCents: 0 });
    const unpaid = applyChange(place([{ itemId: "kota", qty: 2 }]), { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    expect(unpaid.refund).toBeUndefined();
  });

  test("money already repaid is kept when more is left out, so it is never paid twice", () => {
    const paid = place([{ itemId: "kota", qty: 2 }], { payment: { status: "paid", method: "cash", by: "staff-1", at: NOW } });
    const once = applyChange(paid, { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    const repaid = { ...once, refund: { ...once.refund, repaidCents: 3500 } };
    const twice = applyChange(repaid, { lineIndex: 0, action: "leave_out", qty: 1 }, who);
    expect(twice.status).toBe("cancelled");
    expect(twice.refund).toEqual({ owedCents: 7000, repaidCents: 3500 });
    expect(stillOwed(twice)).toBe(3500);
  });

  test("swapping in an item with no usable price is refused", () => {
    const broken = { ...menu, sections: [...menu.sections, { id: "x", name: "X", items: [{ id: "free", name: "Free", priceCents: "10.00", sizes: [] }] }] };
    const order = place([{ itemId: "kota", qty: 1 }]);
    expect(() => applyChange(order, { lineIndex: 0, action: "swap", swapItemId: "free" }, { ...who, menu: broken }))
      .toThrow(expect.objectContaining({ code: "SWAP_NOT_AVAILABLE" }));
  });

  test("left-out items do not count towards the check before Ready", () => {
    const order = place([{ itemId: "kota", qty: 3 }], { status: "preparing" });
    expect(needsCheck(order)).toBe(true);
    const smaller = applyChange(order, { lineIndex: 0, action: "leave_out", qty: 2 }, who);
    expect(needsCheck(smaller)).toBe(false);
    expect(move(smaller, { to: "ready", seen: "preparing", by: "s", at: NOW }).status).toBe("ready");
  });

  test("staff cancelling a paid order owes nothing and shows the money owed back", () => {
    const paid = place([{ itemId: "kota", qty: 2 }], { payment: { status: "paid", method: "card", by: "staff-1", at: NOW } });
    const cancelled = move(paid, { to: "cancelled", seen: "new", by: "staff-1", at: NOW, reason: "Customer phoned" });
    expect(cancelled.dueCents).toBe(0);
    expect(cancelled.totalCents).toBe(7000);
    expect(cancelled.refund).toEqual({ owedCents: 7000, repaidCents: 0 });
    const unpaid = move(place([{ itemId: "kota", qty: 1 }]), { to: "cancelled", seen: "new", by: "s", at: NOW, reason: "x" });
    expect(unpaid.dueCents).toBe(0);
    expect(unpaid.refund).toBeUndefined();
  });
});
