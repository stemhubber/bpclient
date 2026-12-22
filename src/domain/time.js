// Days, weekdays and clock times are counted in Johannesburg (section 4),
// whatever time zone the phone or the server is set to.
export const TIME_ZONE = "Africa/Johannesburg";

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_MS = 24 * 60 * 60 * 1000;

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

// { day: "2026-12-22", weekday: "tue", minutes: 870 } for a moment in time.
export function localParts(ms) {
  if (!Number.isFinite(ms)) throw new TypeError("A time in milliseconds is needed.");
  const parts = {};
  formatter.formatToParts(new Date(ms)).forEach(({ type, value }) => {
    parts[type] = value;
  });
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday.toLowerCase().slice(0, 3),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function dayOf(ms) {
  return localParts(ms).day;
}

export function weekdayOf(ms) {
  return localParts(ms).weekday;
}

// "21:30" -> 1290. Refuses anything that is not a 24-hour HH:MM time.
export function toMinutes(text) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(text));
  if (!match) throw new TypeError(`"${text}" is not a time like 08:00.`);
  return Number(match[1]) * 60 + Number(match[2]);
}

// The moment a Johannesburg clock shows `minutes` on the local day of `ms`,
// plus `dayOffset` days. Works for any zone without daylight saving changes,
// which Johannesburg has not had since 1944.
export function localMoment(ms, minutes, dayOffset = 0) {
  const now = localParts(ms);
  const startOfDay = ms - (now.minutes * 60 * 1000) - (ms % 60000);
  return startOfDay + (dayOffset * DAY_MS) + minutes * 60 * 1000;
}

export function previousWeekday(weekday) {
  return WEEKDAYS[(WEEKDAYS.indexOf(weekday) + 6) % 7];
}

export { WEEKDAYS };
