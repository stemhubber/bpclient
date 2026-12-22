// Opening hours, worked out from the clock whenever they are shown or checked
// (section 9: no job needed).
//
// hours = { mon: [{ open: "08:00", close: "22:00" }], fri: [{ open: "18:00", close: "02:00" }], sun: [] }
// A range whose closing time is at or before its opening time runs past
// midnight into the next day, so "18:00" to "02:00" closes at 2 in the
// morning, and "00:00" to "00:00" is open all day.
import { WEEKDAYS, localMoment, localParts, previousWeekday, toMinutes } from "./time.js";

function rangeOn(range, ms, dayOffset) {
  const open = toMinutes(range.open);
  const close = toMinutes(range.close);
  const startMs = localMoment(ms, open, dayOffset);
  const endMs = localMoment(ms, close, close > open ? dayOffset : dayOffset + 1);
  return { startMs, endMs };
}

// The opening this moment falls in, as { startMs, endMs }, or null when shut.
export function openSession(hours, ms) {
  if (!hours) return null;
  const today = localParts(ms).weekday;
  const candidates = [
    ...(hours[previousWeekday(today)] || []).map((range) => rangeOn(range, ms, -1)),
    ...(hours[today] || []).map((range) => rangeOn(range, ms, 0)),
  ];
  return candidates.find(({ startMs, endMs }) => startMs <= ms && ms < endMs) || null;
}

export function isOpenAt(hours, ms) {
  return openSession(hours, ms) !== null;
}

// Refuses hours that the checks above cannot read.
export function validateHours(hours) {
  const problems = [];
  Object.entries(hours || {}).forEach(([day, ranges]) => {
    if (!WEEKDAYS.includes(day)) problems.push(`${day} is not a day of the week.`);
    if (!Array.isArray(ranges)) {
      problems.push(`${day} needs a list of opening times.`);
      return;
    }
    ranges.forEach((range) => {
      try {
        toMinutes(range?.open);
        toMinutes(range?.close);
      } catch (error) {
        problems.push(`${day}: ${error.message}`);
      }
    });
  });
  return problems;
}

// Whether a shop takes new orders right now: within its hours, and not
// stopped by staff. The board signal check (section 7) is done by the server.
// Hours that cannot be read count as closed, so a typing mistake in the
// setup stops orders instead of crashing them.
export function shopOpenState(shop, ms) {
  if (shop?.takingOrders === false) return { open: false, reason: "stopped" };
  let open;
  try {
    open = isOpenAt(shop?.hours, ms);
  } catch (error) {
    return { open: false, reason: "setup" };
  }
  if (!open) return { open: false, reason: "hours" };
  return { open: true, reason: null };
}
