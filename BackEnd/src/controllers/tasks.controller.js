import Company from "../models/Company.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { audit } from "../services/audit.js";
import { notify } from "../services/notify.js";
import { changeSchedule, checkSlot } from "../services/scheduling.js";

const locked = { $elemMatch: { status: { $nin: ["Scheduled", "Missed"] } } };

export async function listTasks(req, res) {
  const company = req.user.company._id;
  const { site, from, to } = req.query;
  if (site && !await Worksite.exists({ _id: site, company })) throw new AppError(404, "Worksite not found");
  const tasks = await Task.find({
    company, status: "Scheduled",
    ...(site && { worksite: site }),
    ...((from || to) && { date: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
  }).sort({ date: 1, start: 1 });
  res.json(tasks);
}

async function loadTask(req) {
  const task = await Task.findOne({ _id: req.params.id, company: req.user.company._id });
  if (!task) throw new AppError(404, "Task not found");
  return task;
}

async function saveTask(req, existing) {
  const fields = ["worksite", "name", "date", "start", "end", "instructions", "highRiskReason"];
  const values = Object.fromEntries(fields.map((key) => [key, req.body?.[key] ?? existing?.[key]]));
  const workers = [...new Set((req.body?.workers ?? existing?.assignments.map(({ worker }) => worker) ?? []).map(String))];
  const company = await Company.findById(req.user.company._id);
  const worksite = await Worksite.findOne({ _id: values.worksite, company: company._id, status: "Active" });
  if (!worksite) throw new AppError(404, "Active worksite not found");

  const members = new Set(worksite.workers.map(String));
  const eligible = await User.countDocuments({ _id: { $in: workers }, company: company._id, role: "worker", status: "Active" });
  if (!workers.length || workers.length !== eligible || workers.some((worker) => !members.has(worker))) {
    throw new AppError(400, "Assign active workers from this worksite", [{ field: "workers", message: "Assign active workers from this worksite" }]);
  }
  const { level, errors } = await checkSlot({ ...values, company, worksite, workers, taskId: existing?._id });
  if (errors.length) {
    const [{ status, field, message }] = errors;
    throw new AppError(status, message, [{ field, message }]);
  }
  if (level === "High" && !values.highRiskReason?.trim()) {
    const message = "High risk: a written reason is required to save";
    throw new AppError(400, message, [{ field: "highRiskReason", message }]);
  }

  const previous = existing?.assignments.map(({ worker }) => String(worker)) || [];
  const sameSlot = existing && String(existing.worksite) === String(worksite._id)
    && existing.date === values.date && existing.start === values.start && existing.end === values.end;
  const assignments = workers.map((worker) =>
    (sameSlot && existing.assignments.find((entry) => String(entry.worker) === worker)) || { worker });
  const update = {
    ...values, assignments, forecastLevel: level,
    highRiskReason: level === "High" ? values.highRiskReason : "",
  };
  const task = existing
    ? await Task.findOneAndUpdate(
      { _id: existing._id, company: company._id, status: "Scheduled", assignments: { $not: locked } },
      update, { returnDocument: "after", runValidators: true },
    )
    : await Task.create({ ...update, company: company._id, createdBy: req.user._id });
  if (!task) throw new AppError(409, "Tasks that have started or been cancelled cannot be edited");

  if (level === "High") {
    await audit(req.user, "task.high-risk", { type: "Task", id: task._id }, { reason: task.highRiskReason, date: task.date });
  }
  const changed = workers.filter((worker) => previous.includes(worker));
  await Promise.all([
    notify(company._id, workers.filter((worker) => !previous.includes(worker)), "task", `Task assigned: ${task.name}.`, "/my-day"),
    notify(company._id, changed, "task", `Task changed: ${task.name}.`, "/my-day"),
    notify(company._id, previous.filter((worker) => !workers.includes(worker)), "task", `Task assignment cancelled: ${task.name}.`, "/my-day"),
  ]);
  return task;
}

export async function createTask(req, res) {
  const task = await changeSchedule(req.user.company._id, () => saveTask(req));
  res.status(201).json(task);
}

export async function updateTask(req, res) {
  const task = await changeSchedule(req.user.company._id, async () => {
    const existing = await loadTask(req);
    if (existing.status !== "Scheduled" || existing.assignments.some(({ status }) => !["Scheduled", "Missed"].includes(status))) {
      throw new AppError(409, "Tasks that have started or been cancelled cannot be edited");
    }
    return saveTask(req, existing);
  });
  res.json(task);
}

export async function cancelTask(req, res) {
  await changeSchedule(req.user.company._id, async () => {
    const task = await loadTask(req);
    if (task.status === "Cancelled") return;
    const cancelled = await Task.findOneAndUpdate(
      { _id: task._id, company: task.company, status: "Scheduled", assignments: { $not: locked } },
      { status: "Cancelled" },
    );
    if (!cancelled) throw new AppError(409, "Tasks that have started cannot be cancelled");
    await notify(task.company, task.assignments.map(({ worker }) => worker), "task", `Task cancelled: ${task.name}.`, "/my-day");
  });
  res.sendStatus(204);
}
