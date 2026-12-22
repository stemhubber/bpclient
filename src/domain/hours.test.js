import { dayOf, localParts, toMinutes, weekdayOf } from "./time";
import { isOpenAt, openSession, shopOpenState, validateHours } from "./hours";
import { deliveryFee, lastDeliveryMs } from "./areas";

// A Johannesburg clock time as milliseconds. 22 December 2026 is a Tuesday.
const jhb = (text) => Date.parse(`${text}:00+02:00`);

describe("Johannesburg dates", () => {
  test("late evening in UTC is already the next day in Johannesburg", () => {
    expect(dayOf(Date.parse("2026-12-22T22:30:00Z"))).toBe("2026-12-23");
    expect(dayOf(Date.parse("2026-12-22T21:59:00Z"))).toBe("2026-12-22");
  });

  test("the day changes at Johannesburg midnight exactly", () => {
    expect(dayOf(jhb("2026-12-22T23:59"))).toBe("2026-12-22");
    expect(dayOf(jhb("2026-12-23T00:00"))).toBe("2026-12-23");
  });

  test("month and year ends", () => {
    expect(dayOf(jhb("2026-12-31T23:59"))).toBe("2026-12-31");
    expect(dayOf(jhb("2027-01-01T00:00"))).toBe("2027-01-01");
    expect(dayOf(Date.parse("2028-02-28T22:00:00Z"))).toBe("2028-02-29");
  });

  test("weekday and clock minutes", () => {
    expect(weekdayOf(jhb("2026-12-22T10:00"))).toBe("tue");
    expect(localParts(jhb("2026-12-27T13:45"))).toEqual({ day: "2026-12-27", weekday: "sun", minutes: 825 });
  });

  test("times must be 24-hour HH:MM", () => {
    expect(toMinutes("00:00")).toBe(0);
    expect(toMinutes("23:59")).toBe(1439);
    ["24:00", "7:00", "08:60", "", null, "8am"].forEach((bad) => expect(() => toMinutes(bad)).toThrow());
  });
});

describe("opening hours", () => {
  const hours = {
    tue: [{ open: "08:00", close: "14:00" }, { open: "17:00", close: "21:00" }],
    fri: [{ open: "18:00", close: "02:00" }],
    sat: [{ open: "10:00", close: "00:00" }],
    sun: [{ open: "00:00", close: "00:00" }],
  };

  test("open and closed within one day, including a break", () => {
    expect(isOpenAt(hours, jhb("2026-12-22T07:59"))).toBe(false);
    expect(isOpenAt(hours, jhb("2026-12-22T08:00"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-22T13:59"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-22T14:00"))).toBe(false);
    expect(isOpenAt(hours, jhb("2026-12-22T17:30"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-22T21:00"))).toBe(false);
  });

  test("a Friday opening that closes at 2 in the morning", () => {
    expect(isOpenAt(hours, jhb("2026-12-25T23:59"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-26T00:00"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-26T01:59"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-26T02:00"))).toBe(false);
    expect(openSession(hours, jhb("2026-12-26T01:00"))).toEqual({ startMs: jhb("2026-12-25T18:00"), endMs: jhb("2026-12-26T02:00") });
  });

  test("a closing time of 00:00 means midnight, not the start of the day", () => {
    expect(isOpenAt(hours, jhb("2026-12-26T23:59"))).toBe(true);
    // Sunday is open all day, so check Saturday's end on its own.
    expect(openSession({ sat: hours.sat }, jhb("2026-12-27T00:00"))).toBeNull();
  });

  test("00:00 to 00:00 is open all day", () => {
    expect(isOpenAt(hours, jhb("2026-12-27T00:00"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-27T12:00"))).toBe(true);
    expect(isOpenAt(hours, jhb("2026-12-27T23:59"))).toBe(true);
  });

  test("a day with no hours is closed", () => {
    expect(isOpenAt(hours, jhb("2026-12-23T12:00"))).toBe(false);
    expect(isOpenAt(undefined, jhb("2026-12-23T12:00"))).toBe(false);
  });

  test("hours that cannot be read are reported", () => {
    expect(validateHours(hours)).toEqual([]);
    expect(validateHours({ funday: [], mon: [{ open: "8:00", close: "17:00" }], tue: "all day" })).toHaveLength(3);
  });

  test("staff stopping new orders closes the shop even within its hours", () => {
    expect(shopOpenState({ hours, takingOrders: false }, jhb("2026-12-22T09:00"))).toEqual({ open: false, reason: "stopped" });
    expect(shopOpenState({ hours, takingOrders: true }, jhb("2026-12-22T15:00"))).toEqual({ open: false, reason: "hours" });
    expect(shopOpenState({ hours, takingOrders: true }, jhb("2026-12-22T09:00"))).toEqual({ open: true, reason: null });
  });
});

describe("delivery areas", () => {
  const shop = {
    takingOrders: true,
    hours: { fri: [{ open: "18:00", close: "02:00" }], tue: [{ open: "08:00", close: "21:00" }] },
    areas: [
      { id: "centre", name: "Town centre", feeCents: 1500, lastTime: "01:00", paused: false },
      { id: "hill", name: "The hill", feeCents: 2500, lastTime: "20:00", paused: false },
      { id: "farm", name: "Farms", feeCents: 4000, lastTime: "19:00", paused: true },
    ],
  };

  test("collect orders have no fee", () => {
    expect(deliveryFee(shop, { how: "collect" }, jhb("2026-12-22T12:00"))).toEqual({ feeCents: 0, area: null });
  });

  test("delivery adds the area's fee", () => {
    expect(deliveryFee(shop, { how: "delivery", areaId: "hill" }, jhb("2026-12-22T12:00")))
      .toEqual({ feeCents: 2500, area: { id: "hill", name: "The hill" } });
  });

  test("a closed shop refuses before anything else", () => {
    expect(() => deliveryFee(shop, { how: "collect" }, jhb("2026-12-22T22:00")))
      .toThrow(expect.objectContaining({ code: "SHOP_CLOSED" }));
  });

  test("an unknown or paused area refuses", () => {
    expect(() => deliveryFee(shop, { how: "delivery", areaId: "moon" }, jhb("2026-12-22T12:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "unknown" }) }));
    expect(() => deliveryFee(shop, { how: "delivery", areaId: "farm" }, jhb("2026-12-22T12:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "paused" }) }));
  });

  test("after the area's last time, it refuses while the shop is still open", () => {
    expect(deliveryFee(shop, { how: "delivery", areaId: "hill" }, jhb("2026-12-22T20:00")).feeCents).toBe(2500);
    expect(() => deliveryFee(shop, { how: "delivery", areaId: "hill" }, jhb("2026-12-22T20:01")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "late" }) }));
  });

  test("a last time after midnight counts within the same opening", () => {
    const session = { startMs: jhb("2026-12-25T18:00"), endMs: jhb("2026-12-26T02:00") };
    expect(lastDeliveryMs(shop.areas[0], session)).toBe(jhb("2026-12-26T01:00"));
    expect(deliveryFee(shop, { how: "delivery", areaId: "centre" }, jhb("2026-12-25T23:30")).feeCents).toBe(1500);
    expect(deliveryFee(shop, { how: "delivery", areaId: "centre" }, jhb("2026-12-26T00:59")).feeCents).toBe(1500);
    expect(() => deliveryFee(shop, { how: "delivery", areaId: "centre" }, jhb("2026-12-26T01:01")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED" }));
  });

  test("neither collect nor delivery is refused", () => {
    expect(() => deliveryFee(shop, { how: "drone" }, jhb("2026-12-22T12:00")))
      .toThrow(expect.objectContaining({ code: "BAD_REQUEST" }));
  });

  test("with split hours, a last time in the morning means no deliveries in the evening opening", () => {
    const split = {
      takingOrders: true,
      hours: { tue: [{ open: "08:00", close: "14:00" }, { open: "17:00", close: "21:00" }] },
      areas: [{ id: "centre", name: "Town centre", feeCents: 1500, lastTime: "13:30", paused: false }],
    };
    expect(deliveryFee(split, { how: "delivery", areaId: "centre" }, jhb("2026-12-22T13:00")).feeCents).toBe(1500);
    expect(() => deliveryFee(split, { how: "delivery", areaId: "centre" }, jhb("2026-12-22T18:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "late" }) }));
    // Not even in the evening opening's first minute.
    expect(() => deliveryFee(split, { how: "delivery", areaId: "centre" }, Date.parse("2026-12-22T17:00:30+02:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "late" }) }));
  });

  test("the last time counts until the end of that minute", () => {
    const at = (text) => Date.parse(`2026-12-22T${text}+02:00`);
    expect(deliveryFee(shop, { how: "delivery", areaId: "hill" }, at("20:00:15")).feeCents).toBe(2500);
    expect(deliveryFee(shop, { how: "delivery", areaId: "hill" }, at("20:00:59.999")).feeCents).toBe(2500);
    expect(() => deliveryFee(shop, { how: "delivery", areaId: "hill" }, at("20:01:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED" }));
  });

  test("open all day with a last time of 00:00 delivers until midnight", () => {
    const allDay = {
      takingOrders: true,
      hours: { tue: [{ open: "00:00", close: "00:00" }] },
      areas: [{ id: "centre", name: "Town centre", feeCents: 1500, lastTime: "00:00", paused: false }],
    };
    expect(deliveryFee(allDay, { how: "delivery", areaId: "centre" }, jhb("2026-12-22T00:30")).feeCents).toBe(1500);
    expect(deliveryFee(allDay, { how: "delivery", areaId: "centre" }, jhb("2026-12-22T23:59")).feeCents).toBe(1500);
  });

  test("an area with no fee set refuses", () => {
    const noFee = { ...shop, areas: [{ id: "x", name: "X", feeCents: null, lastTime: "20:00" }] };
    expect(() => deliveryFee(noFee, { how: "delivery", areaId: "x" }, jhb("2026-12-22T12:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "fee" }) }));
  });

  test("settings that cannot be read refuse cleanly instead of crashing", () => {
    expect(shopOpenState({ hours: { tue: [{ open: "8:00", close: "17:00" }] } }, jhb("2026-12-22T09:00")))
      .toEqual({ open: false, reason: "setup" });
    const badArea = { ...shop, areas: [{ id: "x", name: "X", feeCents: 100, lastTime: "9pm" }] };
    expect(() => deliveryFee(badArea, { how: "delivery", areaId: "x" }, jhb("2026-12-22T12:00")))
      .toThrow(expect.objectContaining({ code: "AREA_CLOSED", details: expect.objectContaining({ reason: "setup" }) }));
  });
});
