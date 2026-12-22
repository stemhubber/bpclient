// Delivery areas: a fee and a last delivery time each, and a pause switch
// (sections 1 and 4). Collect orders have no area and no fee.
import { fail } from "./errors.js";
import { openSession, shopOpenState } from "./hours.js";
import { localMoment, toMinutes } from "./time.js";

// area = { id, name, feeCents, lastTime: "21:30", paused: false }
// The last time is counted within the current opening, so a shop open from
// 18:00 to 02:00 with a last time of "01:00" delivers until 1 in the morning.
// A last time before the opening started means this opening takes no
// deliveries, unless the opening runs past midnight and the last time falls
// before it closes. With hours 08:00-14:00 and 17:00-21:00 and a last time of
// 13:30, the evening opening takes no deliveries. A last time equal to the
// opening's start means the end of the opening when it runs that long, as
// "00:00" closing does in opening hours: open all day with a last time of
// "00:00" delivers until midnight.
// Returns the start of the last minute, when orders are taken until it ends,
// or -Infinity when this opening takes no deliveries.
export function lastDeliveryMs(area, session) {
  const last = toMinutes(area.lastTime);
  const sameDay = localMoment(session.startMs, last, 0);
  if (sameDay > session.startMs) return sameDay;
  const nextDay = localMoment(session.startMs, last, 1);
  if (nextDay <= session.endMs) return nextDay;
  return sameDay === session.startMs ? sameDay : -Infinity;
}

// Works out the fee for an order, or stops with SHOP_CLOSED or AREA_CLOSED.
export function deliveryFee(shop, { how, areaId }, ms) {
  const state = shopOpenState(shop, ms);
  if (!state.open) fail("SHOP_CLOSED", "This shop is not taking orders right now.", { reason: state.reason });
  if (how === "collect") return { feeCents: 0, area: null };
  if (how !== "delivery") fail("BAD_REQUEST", "Choose collect or delivery.");

  const area = (shop.areas || []).find((candidate) => candidate.id === areaId);
  if (!area) fail("AREA_CLOSED", "This shop does not deliver to that area.", { areaId, reason: "unknown" });
  if (area.paused) fail("AREA_CLOSED", `Deliveries to ${area.name} are paused.`, { areaId, reason: "paused" });
  let lastMs = Infinity;
  try {
    if (area.lastTime) lastMs = lastDeliveryMs(area, openSession(shop.hours, ms));
  } catch (error) {
    fail("AREA_CLOSED", `Deliveries to ${area.name} are not set up.`, { areaId, reason: "setup" });
  }
  // A last time of 20:00 takes orders until 20:00:59.
  if (ms >= lastMs + 60000) {
    fail("AREA_CLOSED", `The last delivery to ${area.name} was at ${area.lastTime}.`, { areaId, reason: "late" });
  }
  if (!Number.isInteger(area.feeCents) || area.feeCents < 0) {
    fail("AREA_CLOSED", `Deliveries to ${area.name} are not set up.`, { areaId, reason: "fee" });
  }
  return { feeCents: area.feeCents, area: { id: area.id, name: area.name } };
}
