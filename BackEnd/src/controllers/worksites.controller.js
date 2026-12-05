import Worksite from "../models/Worksite.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import AppError from "../utils/AppError.js";
import { nowInZone } from "../utils/time.js";
import { notify } from "../services/notify.js";
import { changeSchedule } from "../services/scheduling.js";

const workerFilter = (company) => ({ company, role: "worker", status: "Active" });

const futureTasks = (site, timezone) => {
  const { date, time } = nowInZone(timezone);
  return {
    company: site.company, worksite: site._id, status: "Scheduled",
    $or: [{ date: { $gt: date } }, { date, start: { $gte: time } }],
    assignments: { $not: { $elemMatch: { status: { $nin: ["Scheduled", "Missed"] } } } },
  };
};

async function loadSite(req) {
  const site = await Worksite.findOne({ _id: req.params.id, company: req.user.company._id });
  if (!site) throw new AppError(404, "Worksite not found");
  return site;
}

export async function listWorksites(req, res) {
  const filter = { company: req.user.company._id, status: "Active" };
  if (req.query.search) {
    const text = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(text, "i");
    filter.$or = [{ name: match }, { project: match }];
  }
  res.json(await Worksite.find(filter).sort({ name: 1 }));
}

export async function listWorkers(req, res) {
  res.json(await User.find(workerFilter(req.user.company._id)).select("name").sort({ name: 1 }));
}

async function siteValues(body, company) {
  const values = {};
  for (const key of ["name", "project"]) {
    if (body?.[key] !== undefined) values[key] = body[key];
  }
  if (body?.location) {
    for (const key of ["lat", "lng", "address"]) {
      if (body.location[key] !== undefined) values[`location.${key}`] = body.location[key];
    }
  }
  if (body?.workers) {
    const workers = [...new Set(body.workers)];
    const count = await User.countDocuments({ ...workerFilter(company), _id: { $in: workers } });
    if (count !== workers.length) throw new AppError(400, "Select workers from your company");
    values.workers = workers;
  }
  return values;
}

export async function createWorksite(req, res) {
  const company = req.user.company._id;
  const values = await siteValues(req.body, company);
  res.status(201).json(await Worksite.create({ ...values, company }));
}

export async function getWorksite(req, res) {
  const site = await loadSite(req);
  const count = await Task.countDocuments(futureTasks(site, req.user.company.timezone));
  res.json({ ...site.toJSON(), futureTasks: count });
}

export async function updateWorksite(req, res) {
  const site = await changeSchedule(req.user.company._id, async () => {
    const existing = await loadSite(req);
    if (existing.status !== "Active") throw new AppError(409, "Archived worksites cannot be edited");
    existing.set(await siteValues(req.body, existing.company));
    return existing.save();
  });
  res.json(site);
}

export async function deleteWorksite(req, res) {
  const cancelledTasks = await changeSchedule(req.user.company._id, async () => {
    const site = await loadSite(req);
    if (site.status === "Active") {
      site.status = "Archived";
      await site.save();
    }
    const filter = futureTasks(site, req.user.company.timezone);
    const tasks = await Task.find(filter).select("assignments");
    const workers = new Set();
    let count = 0;
    for (const task of tasks) {
      const result = await Task.updateOne({ ...filter, _id: task._id }, { status: "Cancelled" });
      if (!result.modifiedCount) continue;
      count += 1;
      for (const { worker } of task.assignments) workers.add(String(worker));
    }
    await notify(site.company, [...workers], "task", `Future tasks cancelled at ${site.name}.`, "/my-day");
    return count;
  });
  res.json({ cancelledTasks });
}
