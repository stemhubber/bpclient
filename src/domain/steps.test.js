import { STATUSES, canMove, cannotDeliver, customerCanAddNote, customerCanCancel, move, needsCheck, nextSteps } from "./steps";
import { DomainError } from "./errors";

// What an attempt ends in: the new status, or the error code.
function outcome(attempt) {
  try {
    return { status: attempt().status };
  } catch (error) {
    return { code: error.code };
  }
}

const order = (status, how = "collect", qty = 1) => ({
  status,
  how,
  version: 4,
  lines: [{ itemId: "kota", qty, unitCents: 3500, lineCents: 3500 * qty }],
  history: [],
});

// Every step the architecture allows (section 6). Anything not listed is refused.
const ALLOWED = {
  collect: {
    new: ["preparing", "cancelled"],
    preparing: ["ready", "cancelled"],
    ready: ["collected", "cancelled"],
    collected: [],
    on_the_way: [],
    delivered: [],
    cancelled: [],
  },
  delivery: {
    new: ["preparing", "cancelled"],
    preparing: ["ready", "cancelled"],
    ready: ["on_the_way", "cancelled"],
    collected: [],
    on_the_way: ["delivered"],
    delivered: [],
    cancelled: [],
  },
};

describe("every allowed and refused step", () => {
  Object.entries(ALLOWED).forEach(([how, table]) => {
    STATUSES.forEach((from) => {
      STATUSES.forEach((to) => {
        const allowed = table[from].includes(to);
        test(`${how}: ${from} -> ${to} is ${allowed ? "allowed" : "refused"}`, () => {
          expect(canMove(order(from, how), to)).toBe(allowed);
          const attempt = () => move(order(from, how), { to, seen: from, by: "staff-1", at: 1000, reason: "Customer asked", checked: true });
          expect(outcome(attempt)).toEqual(allowed ? { status: to } : { code: "STEP_NOT_ALLOWED" });
        });
      });
    });
  });

  test("an order with no valid way of getting the food cannot move", () => {
    expect(nextSteps({ status: "new", how: "teleport" })).toEqual([]);
  });
});

describe("moving an order", () => {
  test("adds to the history, raises the version and keeps the old order unchanged", () => {
    const before = order("new");
    const after = move(before, { to: "preparing", seen: "new", by: "staff-1", at: 5000 });
    expect(after.version).toBe(5);
    expect(after.history).toEqual([{ status: "preparing", at: 5000, by: "staff-1" }]);
    expect(after.open).toBe(true);
    expect(before.status).toBe("new");
  });

  test("finished orders are no longer open", () => {
    const after = move(order("ready"), { to: "collected", seen: "ready", by: "staff-1", at: 1 });
    expect(after.open).toBe(false);
  });

  test("a second person who saw an older step gets ORDER_MOVED", () => {
    const first = move(order("new"), { to: "preparing", seen: "new", by: "staff-1", at: 1 });
    expect(() => move(first, { to: "preparing", seen: "new", by: "staff-2", at: 2 }))
      .toThrow(expect.objectContaining({ code: "ORDER_MOVED" }));
  });

  test("cancelling needs a reason, and keeps it", () => {
    expect(() => move(order("new"), { to: "cancelled", seen: "new", by: "s", at: 1, reason: "  " }))
      .toThrow(expect.objectContaining({ code: "REASON_NEEDED" }));
    const after = move(order("new"), { to: "cancelled", seen: "new", by: "s", at: 1, reason: "Customer phoned" });
    expect(after.history[0].reason).toBe("Customer phoned");
  });
});

describe("check before Ready", () => {
  test("orders of three or more items need every item ticked", () => {
    const big = order("preparing", "collect", 3);
    expect(needsCheck(big)).toBe(true);
    expect(() => move(big, { to: "ready", seen: "preparing", by: "s", at: 1 }))
      .toThrow(expect.objectContaining({ code: "CHECK_NEEDED" }));
    const after = move(big, { to: "ready", seen: "preparing", by: "s", at: 1, checked: true });
    expect(after.history[0].checkedBy).toBe("s");
  });

  test("smaller orders keep one tap", () => {
    const small = order("preparing", "collect", 2);
    expect(needsCheck(small)).toBe(false);
    expect(move(small, { to: "ready", seen: "preparing", by: "s", at: 1 }).status).toBe("ready");
  });
});

describe("cannot deliver", () => {
  test("returns the order to Ready with a flag and the reason", () => {
    const after = cannotDeliver(order("on_the_way", "delivery"), { seen: "on_the_way", by: "driver-1", at: 9, reason: "Gate locked" });
    expect(after.status).toBe("ready");
    expect(after.cannotDeliver).toBe(true);
    expect(after.history[0]).toMatchObject({ status: "ready", cannotDeliver: true, reason: "Gate locked" });
  });

  test("the flag clears when the order is sent again", () => {
    const back = cannotDeliver(order("on_the_way", "delivery"), { seen: "on_the_way", by: "d", at: 9, reason: "No answer" });
    expect(move(back, { to: "on_the_way", seen: "ready", by: "d", at: 10 }).cannotDeliver).toBeUndefined();
    expect(nextSteps(back)).toEqual(["on_the_way", "cancelled"]);
  });

  test("is refused unless the order is on the way, or without a reason", () => {
    expect(() => cannotDeliver(order("ready", "delivery"), { seen: "ready", by: "d", at: 1, reason: "x" }))
      .toThrow(expect.objectContaining({ code: "STEP_NOT_ALLOWED" }));
    expect(() => cannotDeliver(order("on_the_way", "delivery"), { seen: "on_the_way", by: "d", at: 1, reason: "" }))
      .toThrow(expect.objectContaining({ code: "REASON_NEEDED" }));
  });

  test("from a screen that is out of date, stops with ORDER_MOVED", () => {
    expect(() => cannotDeliver(order("delivered", "delivery"), { seen: "on_the_way", by: "d", at: 1, reason: "x" }))
      .toThrow(expect.objectContaining({ code: "ORDER_MOVED", details: { status: "delivered", version: 4 } }));
  });
});

describe("errors", () => {
  test("travel in the one form the app and the server share", () => {
    const error = new DomainError("ORDER_MOVED", "Someone else has already moved this order.", { status: "ready" });
    expect(JSON.parse(JSON.stringify(error))).toEqual({ code: "ORDER_MOVED", message: "Someone else has already moved this order.", details: { status: "ready" } });
    expect(new DomainError("BAD_REQUEST", "No.").toJSON()).toEqual({ code: "BAD_REQUEST", message: "No.", details: null });
  });
});

describe("what the customer may do", () => {
  test("cancel only while new", () => {
    expect(STATUSES.filter((status) => customerCanCancel({ status }))).toEqual(["new"]);
  });

  test("add a note only while new or preparing", () => {
    expect(STATUSES.filter((status) => customerCanAddNote({ status }))).toEqual(["new", "preparing"]);
  });
});
