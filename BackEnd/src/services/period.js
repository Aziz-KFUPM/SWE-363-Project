import { nowInZone } from "../utils/time.js";

// Calendar date n days after "YYYY-MM-DD"
export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// The instant a calendar date starts in a time zone, e.g. 2026-12-05 in Riyadh is 2026-12-04T21:00Z
export function startOfDay(date, timeZone) {
  const guess = new Date(`${date}T00:00:00Z`);
  const local = nowInZone(timeZone, guess);
  const offset = Date.parse(`${local.date}T${local.time}:00Z`) - guess.getTime();
  return new Date(guess.getTime() - offset);
}

// Mongo filter for a Date field between two calendar dates, both included
export function dateRange(from, to, timeZone) {
  if (!from && !to) return null;
  return {
    ...(from && { $gte: startOfDay(from, timeZone) }),
    ...(to && { $lt: startOfDay(addDays(to, 1), timeZone) }),
  };
}

// Date and time of an instant as shown to users of a company
export const localStamp = (at, timeZone) => nowInZone(timeZone, at);
