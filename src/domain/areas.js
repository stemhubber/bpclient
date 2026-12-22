// Delivery areas: a fee and a last delivery time each, and a pause switch
// (sections 1 and 4). Collect orders have no area and no fee.
import { fail } from "./errors.js";
import { openSession, shopOpenState } from "./hours.js";
import { localMoment, localParts, toMinutes } from "./time.js";

// area = { id, name, feeCents, lastTime: "21:30", paused: false }
// The last time is counted within the current opening, so a shop open from
// 18:00 to 02:00 with a last time of "01:00" delivers until 1 in the morning.
export function lastDeliveryMs(area, session) {
  const last = toMinutes(area.lastTime);
  const opening = localParts(session.startMs).minutes;
  return localMoment(session.startMs, last, last >= opening ? 0 : 1);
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
  if (area.lastTime && ms > lastDeliveryMs(area, openSession(shop.hours, ms))) {
    fail("AREA_CLOSED", `The last delivery to ${area.name} was at ${area.lastTime}.`, { areaId, reason: "late" });
  }
  if (!Number.isInteger(area.feeCents) || area.feeCents < 0) {
    fail("AREA_CLOSED", `Deliveries to ${area.name} are not set up.`, { areaId, reason: "fee" });
  }
  return { feeCents: area.feeCents, area: { id: area.id, name: area.name } };
}
