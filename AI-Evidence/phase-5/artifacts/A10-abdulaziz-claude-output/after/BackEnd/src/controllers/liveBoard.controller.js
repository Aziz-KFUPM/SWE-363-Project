import Task from "../models/Task.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { nowInZone, toMinutes } from "../utils/time.js";
import { notifyOnce, supervisorIds } from "../services/notify.js";

export const MISSED_AFTER = 30; // minutes after the start without a check-in

// State shown for one worker on one task. "Late" and "Missed" are worked out from the clock and never saved,
// so a worker can still check in during the rest of the check-in window (FR-W2) and the row then changes.
export function assignmentState(task, assignment, now) {
  const a = assignment;
  if (a.status !== "Scheduled") {
    const open = a.breaks.find((b) => !b.end);
    const event = {
      "In progress": `Check-in ${a.checkIn?.time}`,
      "On break": `Break ${open?.start}`,
      Completed: `Completed ${a.completedAt}`,
      Incomplete: `Incomplete: ${a.incompleteReason}`,
      Missed: "No check-in",
    }[a.status];
    return { state: a.status, event };
  }
  if (task.date > now.date) return { state: "Not checked in", event: `Starts ${task.date} ${task.start}` };
  if (task.date < now.date) return { state: "Missed", event: "No check-in" };
  const late = toMinutes(now.time) - toMinutes(task.start);
  if (late < 0) return { state: "Not checked in", event: `Starts ${task.start}` };
  return { state: late < MISSED_AFTER ? "Late" : "Missed", event: `Start +${late} min` };
}

function row(task, assignment, now) {
  const a = assignment;
  const flags = [];
  if (a.checkIn?.outsideRadius) flags.push("Outside radius");
  if (a.checkIn?.time && a.checkIn.time > task.start) flags.push("Late check-in");
  return {
    id: `${task.id}-${a.worker._id}`,
    worker: { id: a.worker.id, name: a.worker.name },
    task: { id: task.id, name: task.name, start: task.start, end: task.end },
    site: { id: task.worksite.id, name: task.worksite.name },
    ...assignmentState(task, a, now),
    checkIn: a.checkIn?.time ? { time: a.checkIn.time, distance: a.checkIn.distance, reason: a.checkIn.reason } : null,
    breaks: a.breaks.map((b) => `${b.start} - ${b.end || "now"}`),
    flags,
  };
}

// GET /api/live-board?site=&date= – FR-SV5: every assignment of the day with its current state
export async function getLiveBoard(req, res) {
  const company = req.user.company._id;
  const now = nowInZone(req.user.company.timezone);
  const date = req.query.date || now.date;
  const { site } = req.query;
  if (site && !(await Worksite.exists({ _id: site, company }))) throw new AppError(404, "Worksite not found");

  const tasks = await Task.find({ company, date, status: "Scheduled", ...(site && { worksite: site }) })
    .populate("worksite", "name")
    .populate("assignments.worker", "name")
    .sort({ start: 1, name: 1 });
  const rows = tasks.flatMap((task) => task.assignments.filter((a) => a.worker).map((a) => row(task, a, now)));

  // Supervisors hear about each of today's missed check-ins once, however often the board is opened
  const missed = date === now.date ? rows.filter((r) => r.state === "Missed") : [];
  if (missed.length) {
    const supervisors = await supervisorIds(company);
    await Promise.all(missed.map((r) => notifyOnce(company, supervisors, `missed:${r.task.id}:${r.worker.id}`,
      "missed-check-in", `${r.worker.name} missed the ${r.task.name} check-in at ${r.site.name}`, "/live-board")));
  }

  const counts = rows.reduce((acc, r) => ({ ...acc, [r.state]: (acc[r.state] || 0) + 1 }), {});
  res.json({ date, time: now.time, rows, counts });
}
