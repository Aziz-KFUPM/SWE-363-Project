import Task from "../models/Task.js";
import AppError from "../utils/AppError.js";
import { nowInZone } from "../utils/time.js";
import { distanceMeters, formatDistance, CHECK_IN_RADIUS } from "../services/geo.js";
import { assignmentFor, checkInWindow, latestWeather, siteReady, taskView } from "../services/workday.js";

// Loads a task of the user's company; a worker only sees tasks assigned to them
async function loadTask(req) {
  const task = await Task.findOne({ _id: req.params.id, company: req.user.company._id }).populate("worksite", "name project location");
  const mine = task && assignmentFor(task, req.user._id);
  if (!task || (req.user.role === "worker" && !mine)) throw new AppError(404, "Task not found");
  return { task, mine };
}

// Sends the updated task back after every action
async function respond(res, task, user, message) {
  res.json({ message, task: taskView(task, user.role === "worker" ? user._id : null) });
}

// Closes an open break at the given time
function closeBreak(assignment, time) {
  const open = assignment.breaks.find((b) => !b.end);
  if (open) open.end = time;
}

// GET /api/tasks/:id – FR-W1 task details with site weather and readiness
export async function getTask(req, res) {
  const { task } = await loadTask(req);
  const { date } = nowInZone(req.user.company.timezone);
  res.json({
    task: taskView(task, req.user.role === "worker" ? req.user._id : null),
    weather: await latestWeather(task.worksite._id),
    ready: await siteReady(task.worksite._id, date),
  });
}

// POST /api/tasks/:id/check-in – FR-W2
export async function checkIn(req, res) {
  const { task, mine } = await loadTask(req);
  const { date, time } = nowInZone(req.user.company.timezone);
  const { lat, lng, reason } = req.body;

  if (task.status === "Cancelled") throw new AppError(409, "This task was cancelled");
  if (mine.status !== "Scheduled") throw new AppError(409, "You have already checked in to this task");
  if (task.date !== date) throw new AppError(400, `Check-in is only possible on ${task.date}`);
  const window = checkInWindow(task.start);
  if (time < window.from || time > window.to) throw new AppError(400, `Check-in is open from ${window.from} to ${window.to}`);

  // Distance to the site; no location counts as outside the radius
  const hasLocation = typeof lat === "number" && typeof lng === "number";
  const distance = hasLocation ? distanceMeters(task.worksite.location, { lat, lng }) : null;
  const outsideRadius = !hasLocation || distance > CHECK_IN_RADIUS;
  if (outsideRadius && !reason) {
    const message = hasLocation ? `You appear to be ${formatDistance(distance)} from the site` : "Your location is not available";
    throw new AppError(409, message, [{ field: "reason", message: "A reason is required to check in outside the 300 m radius" }]);
  }

  mine.checkIn = { time, lat, lng, distance, outsideRadius, reason: outsideRadius ? reason : undefined };
  mine.status = "In progress";
  await task.save();
  respond(res, task, req.user, `Checked in at ${time}${outsideRadius ? " (flagged for your supervisor)" : ""}`);
}

// POST /api/tasks/:id/breaks/start – FR-W3
export async function startBreak(req, res) {
  const { task, mine } = await loadTask(req);
  if (mine.status === "On break") throw new AppError(409, "A break is already open");
  if (mine.status !== "In progress") throw new AppError(409, "You must be checked in to start a break");
  const { time } = nowInZone(req.user.company.timezone);
  mine.breaks.push({ start: time });
  mine.status = "On break";
  await task.save();
  respond(res, task, req.user, `Break started at ${time}`);
}

// POST /api/tasks/:id/breaks/end – FR-W3
export async function endBreak(req, res) {
  const { task, mine } = await loadTask(req);
  if (mine.status !== "On break") throw new AppError(409, "There is no open break");
  const { time } = nowInZone(req.user.company.timezone);
  closeBreak(mine, time);
  mine.status = "In progress";
  await task.save();
  respond(res, task, req.user, `Break ended at ${time}`);
}

// POST /api/tasks/:id/complete – FR-W4: closes any open break
export async function complete(req, res) {
  const { task, mine } = await loadTask(req);
  if (!["In progress", "On break"].includes(mine.status)) throw new AppError(409, "You must be checked in to complete this task");
  const { time } = nowInZone(req.user.company.timezone);
  closeBreak(mine, time);
  mine.completedAt = time;
  mine.note = req.body.note;
  mine.status = "Completed";
  await task.save();
  respond(res, task, req.user, `Task completed at ${time}`);
}

// POST /api/tasks/:id/incomplete – FR-W4 "Couldn't finish"
export async function incomplete(req, res) {
  const { task, mine } = await loadTask(req);
  if (!["In progress", "On break"].includes(mine.status)) throw new AppError(409, "You must be checked in to mark this task incomplete");
  const { time } = nowInZone(req.user.company.timezone);
  closeBreak(mine, time);
  mine.incompleteReason = req.body.reason;
  mine.status = "Incomplete";
  await task.save();
  respond(res, task, req.user, `Marked incomplete: ${req.body.reason}`);
}
