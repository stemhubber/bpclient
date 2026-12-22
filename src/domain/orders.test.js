import {
  allowedNextStatuses,
  buildOrder,
  canTransition,
  cartTotalCents,
  CHECKOUT_FAILED,
  checkoutPayload,
  customerMessage,
  formatRand,
  groupCartLines,
  receiptTotalCents,
  storeIdVariants,
  toCents,
  toLegacyRows,
} from "./orders";

const kota = { id: 7, name: "Kota", price: 35, waitingTime: "10 minutes", description: "", image: "" };
const chips = { id: 9, name: "Chips", price: 12.5, waitingTime: "5 minutes", description: "", image: "" };
const user = { uid: "+27000000001", name: "Thandi" };

describe("money", () => {
  test("converts rands to integer cents without float drift", () => {
    expect(toCents(12.5)).toBe(1250);
    expect(toCents("0.1")).toBe(10);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(-5)).toBe(0);
    expect(toCents("abc")).toBe(0);
  });

  test("formats whole and fractional rand amounts", () => {
    expect(formatRand(3500)).toBe("R35");
    expect(formatRand(1250)).toBe("R12.50");
  });
});

describe("cart grouping", () => {
  test("collapses repeated taps into quantity lines", () => {
    const lines = groupCartLines([kota, chips, kota]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ name: "Kota", quantity: 2, unitPriceCents: 3500, lineTotalCents: 7000 });
    expect(lines[1]).toMatchObject({ name: "Chips", quantity: 1, lineTotalCents: 1250 });
  });

  test("keeps decimal prices that the old parseInt total dropped", () => {
    expect(cartTotalCents([kota, chips])).toBe(4750);
  });

  test("uses toJSON when cart entries are Product instances", () => {
    const product = { toJSON: () => kota };
    expect(groupCartLines([product])[0].name).toBe("Kota");
  });
});

describe("buildOrder", () => {
  const base = { cart: [kota, kota, chips], user, storeId: 4, paymentMethod: "cod", note: " no onions ", orderNumber: 23, nowMs: 1_700_000_000_000 };

  test("creates one aggregate with a server-comparable total", () => {
    const order = buildOrder(base);
    expect(order.id).toBe("1700000000000-23");
    expect(order.storeId).toBe("4");
    expect(order.totalCents).toBe(8250);
    expect(order.itemCount).toBe(3);
    expect(order.payment).toEqual({ method: "cod", status: "unpaid" });
    expect(order.note).toBe("no onions");
    expect(order.statusHistory).toEqual([{ status: "Pending", atMs: 1_700_000_000_000 }]);
  });

  test("falls back to in-store payment for unknown methods", () => {
    expect(buildOrder({ ...base, paymentMethod: "online" }).payment.method).toBe("instore");
  });

  test("rejects an empty cart, a missing store or a missing user", () => {
    expect(() => buildOrder({ ...base, cart: [] })).toThrow(/cart is empty/);
    expect(() => buildOrder({ ...base, storeId: undefined })).toThrow(/store/);
    expect(() => buildOrder({ ...base, user: null })).toThrow(/Log in/);
  });
});

describe("checkout", () => {
  test("the customer sees order problems, but never database or network errors", () => {
    let problem = null;
    try {
      buildOrder({ cart: [], user, storeId: 4, nowMs: 1 });
    } catch (error) {
      problem = error;
    }
    expect(customerMessage(problem)).toBe("Your cart is empty.");
    expect(customerMessage(new Error("FirebaseError: Missing or insufficient permissions."))).toBe(CHECKOUT_FAILED);
    expect(customerMessage(undefined)).toBe(CHECKOUT_FAILED);
  });

  test("the order goes to the store in the address, not the last store opened", () => {
    const payload = checkoutPayload({ routeStoreId: "5", orderKey: "key-1", paymentMethod: "cod", note: "", user });
    expect(payload).toEqual({ orderKey: "key-1", paymentMethod: "cod", note: "", user: { uid: user.uid, name: user.name }, storeId: "5" });
  });
});

describe("status transitions", () => {
  test("moves forward or cancels, never backwards", () => {
    expect(allowedNextStatuses("Pending")).toEqual(["Preparing", "Ready", "Completed", "Cancelled"]);
    expect(canTransition("Ready", "Completed")).toBe(true);
    expect(canTransition("Ready", "Pending")).toBe(false);
  });

  test("terminal orders cannot change", () => {
    expect(allowedNextStatuses("Completed")).toEqual([]);
    expect(allowedNextStatuses("Cancelled")).toEqual([]);
  });
});

describe("legacy compatibility", () => {
  test("expands an aggregate into one row per unit for existing views", () => {
    const order = { ...buildOrder({ cart: [kota, kota, chips], user, storeId: 4, orderNumber: 1, nowMs: 1 }), firestoreId: "abc" };
    const rows = toLegacyRows(order);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.product.name)).toEqual(["Kota", "Kota", "Chips"]);
    expect(rows.every((r) => r.firestoreId === "abc" && r.id === order.id)).toBe(true);
    expect(rows[2].product.price).toBe(12.5);
    expect(receiptTotalCents(rows)).toBe(8250);
  });

  test("passes legacy per-item docs through and totals them", () => {
    const legacy = { id: "1-2", product: { name: "Kota", price: 35 }, storeId: "4" };
    expect(toLegacyRows(legacy)).toEqual([legacy]);
    expect(receiptTotalCents([legacy, legacy])).toBe(7000);
  });

  test("matches both string and numeric legacy store ids", () => {
    expect(storeIdVariants(4)).toEqual(["4", 4]);
    expect(storeIdVariants("abc")).toEqual(["abc"]);
    expect(storeIdVariants(undefined)).toEqual([]);
  });
});

describe("pilot orders on the old screens", () => {
  const pilot = {
    shopId: "sample-grill",
    number: 7,
    placedAt: 1_700_000_000_000,
    status: "preparing",
    lines: [
      { itemId: "kota", name: "Kota", size: null, unitCents: 3500, qty: 2, lineCents: 7000, ifOut: "contact" },
      { itemId: "wings", name: "Wings", size: "6 pieces", unitCents: 6000, qty: 1, lineCents: 6000, ifOut: "swap" },
    ],
    changes: [
      { lineIndex: 0, action: "leave_out", qty: 1 },
      { lineIndex: 1, action: "swap", qty: 1, swapTo: { itemId: "chips", name: "Chips", size: null, unitCents: 1250 }, chargedUnitCents: 1250 },
    ],
    feeCents: 0,
    totalCents: 13000,
    dueCents: 4750,
  };

  test("become one row per unit still being made, with old status names", () => {
    const rows = toLegacyRows(pilot);
    expect(rows.map((r) => r.product.name)).toEqual(["Kota", "Chips"]);
    expect(rows[0]).toMatchObject({ id: "1700000000000-7", orderNumber: 7, storeId: "sample-grill", status: "Preparing", totalCents: 4750 });
    expect(receiptTotalCents(rows)).toBe(4750);
  });

  test("carry no customer details", () => {
    expect(toLegacyRows(pilot)[0].user).toEqual({ uid: null, name: "Order 7" });
  });

  test("map every pilot step to a status the old screens know", () => {
    ["new", "preparing", "ready", "on_the_way", "collected", "delivered", "cancelled"].forEach((status) => {
      expect(["Pending", "Preparing", "Ready", "Completed", "Cancelled"]).toContain(toLegacyRows({ ...pilot, status })[0].status);
    });
  });

  test("an order where everything ran out still shows, as cancelled", () => {
    const allOut = { ...pilot, status: "cancelled", changes: [{ lineIndex: 0, action: "leave_out", qty: 2 }, { lineIndex: 1, action: "leave_out", qty: 1 }], dueCents: 0 };
    const rows = toLegacyRows(allOut);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "Cancelled", totalCents: 0, orderNumber: 7 });
  });
});
