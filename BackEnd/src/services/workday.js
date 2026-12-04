import WeatherReading from "../models/WeatherReading.js";
import Checklist from "../models/Checklist.js";
import { fromMinutes, toMinutes } from "../utils/time.js";

// Newest stored weather for a site, or null
export async function latestWeather(worksiteId) {
  const reading = await WeatherReading.findOne({ worksite: worksiteId }).sort({ fetchedAt: -1 });
  if (!reading) return null;
  return { ...reading.current.toObject(), fetchedAt: reading.fetchedAt };
}

// Today's checklist result for a site: true, false or null when not submitted
export async function siteReady(worksiteId, date) {
  const checklist = await Checklist.findOne({ worksite: worksiteId, date }).sort({ revision: -1 });
  return checklist ? checklist.ready : null;
}

// Restricted period covering a date, as { from, to } daily times, or null
export function restrictionFor(rules, date) {
  const period = rules.restrictedPeriods.find((p) => p.startDate <= date && date <= p.endDate);
  return period ? { from: period.dailyStart, to: period.dailyEnd } : null;
}

// Check-in opens 30 min before the start and closes 60 min after it (FR-W2)
export const checkInWindow = (start) => ({ from: fromMinutes(toMinutes(start) - 30), to: fromMinutes(toMinutes(start) + 60) });

// The assignment of one worker inside a task
export const assignmentFor = (task, userId) => task.assignments.find((a) => String(a.worker._id || a.worker) === String(userId));

// Shape of a task sent to the worker screens
export function taskView(task, userId) {
  const mine = userId ? assignmentFor(task, userId) : null;
  return {
    id: task.id,
    name: task.name,
    instructions: task.instructions,
    date: task.date,
    start: task.start,
    end: task.end,
    status: task.status,
    site: { id: task.worksite.id, name: task.worksite.name, project: task.worksite.project, location: task.worksite.location },
    checkInWindow: checkInWindow(task.start),
    ...(mine ? { myAssignment: mine.toObject() } : { assignments: task.assignments.map((a) => a.toObject()) }),
  };
}
