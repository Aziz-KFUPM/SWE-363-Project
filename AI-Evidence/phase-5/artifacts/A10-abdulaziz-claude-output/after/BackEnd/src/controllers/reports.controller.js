import mongoose from "mongoose";
import Checklist from "../models/Checklist.js";
import Incident from "../models/Incident.js";
import Task from "../models/Task.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { fromMinutes, nowInZone, toMinutes } from "../utils/time.js";
import { dateRange } from "../services/period.js";
import { MISSED_AFTER } from "./liveBoard.controller.js";

// A saved "Missed" status, or still "Scheduled" after the 30-minute mark (same rule as the live board)
function missedCondition(now) {
  const minutes = toMinutes(now.time);
  const cutoff = minutes >= MISSED_AFTER ? fromMinutes(minutes - MISSED_AFTER) : ""; // "" never matches a start time
  return {
    $or: [
      { $eq: ["$assignments.status", "Missed"] },
      { $and: [
        { $eq: ["$assignments.status", "Scheduled"] },
        { $or: [{ $lt: ["$date", now.date] }, { $and: [{ $eq: ["$date", now.date] }, { $lte: ["$start", cutoff] }] }] },
      ] },
    ],
  };
}

// Task numbers: assignments, completions, missed check-ins, High authorizations and checklist coverage
async function taskSummary(match, now) {
  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } });
  const [result] = await Task.aggregate([
    { $match: match },
    { $facet: {
      assignments: [
        { $unwind: "$assignments" },
        { $group: {
          _id: null,
          scheduled: { $sum: 1 },
          completed: count({ $eq: ["$assignments.status", "Completed"] }),
          missed: count(missedCondition(now)),
        } },
      ],
      highAuthorizations: [{ $match: { forecastLevel: "High" } }, { $count: "n" }],
      // A site-day is a site with at least one task on a date up to today; it is covered when a checklist was submitted for it
      checklists: [
        { $match: { date: { $lte: now.date } } },
        { $group: { _id: { worksite: "$worksite", date: "$date" } } },
        { $lookup: {
          from: Checklist.collection.name,
          let: { worksite: "$_id.worksite", date: "$_id.date" },
          pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$worksite", "$$worksite"] }, { $eq: ["$date", "$$date"] }] } } }, { $limit: 1 }],
          as: "checklist",
        } },
        { $group: { _id: null, total: { $sum: 1 }, done: count({ $gt: [{ $size: "$checklist" }, 0] }) } },
      ],
    } },
  ]);
  const a = result.assignments[0] || { scheduled: 0, completed: 0, missed: 0 };
  const c = result.checklists[0] || { total: 0, done: 0 };
  return {
    scheduled: a.scheduled,
    completed: a.completed,
    missed: a.missed,
    highAuthorizations: result.highAuthorizations[0]?.n || 0,
    checklistDone: c.done,
    checklistTotal: c.total,
  };
}

// Incidents per ISO week (in the company time zone) and per type
async function incidentSummary(match, timeZone) {
  const [result] = await Incident.aggregate([
    { $match: match },
    { $facet: {
      total: [{ $count: "n" }],
      perWeek: [
        { $group: {
          _id: { year: { $isoWeekYear: { date: "$createdAt", timezone: timeZone } }, week: { $isoWeek: { date: "$createdAt", timezone: timeZone } } },
          count: { $sum: 1 },
        } },
        { $sort: { "_id.year": 1, "_id.week": 1 } },
        { $project: { _id: 0, year: "$_id.year", week: { $concat: ["W", { $toString: "$_id.week" }] }, count: 1 } },
      ],
      byType: [
        { $group: { _id: "$type", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $project: { _id: 0, type: "$_id", count: 1 } },
      ],
      byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
    } },
  ]);
  return {
    total: result.total[0]?.n || 0,
    perWeek: result.perWeek,
    byType: result.byType,
    byStatus: Object.fromEntries(result.byStatus.map((s) => [s._id, s.count])),
  };
}

// GET /api/reports?from=&to=&site= – FR-SV7 compliance summary built with aggregation pipelines
export async function getReport(req, res) {
  const company = req.user.company._id;
  const timeZone = req.user.company.timezone;
  const { from, to, site } = req.query;

  let worksite = null;
  if (site) {
    worksite = await Worksite.findOne({ _id: site, company }).select("name");
    if (!worksite) throw new AppError(404, "Worksite not found");
  }
  const siteFilter = worksite ? { worksite: new mongoose.Types.ObjectId(site) } : {};

  const [tasks, incidents] = await Promise.all([
    taskSummary({ company, status: "Scheduled", date: { $gte: from, $lte: to }, ...siteFilter }, nowInZone(timeZone)),
    incidentSummary({ company, createdAt: dateRange(from, to, timeZone), ...siteFilter }, timeZone),
  ]);

  res.json({
    from,
    to,
    site: worksite ? { id: worksite.id, name: worksite.name } : null,
    tasks,
    incidents,
    empty: tasks.scheduled === 0 && incidents.total === 0,
  });
}
