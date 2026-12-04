import Company from "../models/Company.js";
import Task from "../models/Task.js";
import Worksite from "../models/Worksite.js";
import { nowInZone } from "../utils/time.js";
import { assignmentFor, latestWeather, restrictionFor, siteReady } from "../services/workday.js";

// GET /api/my/day – FR-W1: today's tasks, site heat risk, restricted period and paused flag
export async function getMyDay(req, res) {
  const company = await Company.findById(req.user.company._id);
  const { date, time } = nowInZone(company.timezone);

  const tasks = await Task.find({ company: company._id, date, status: "Scheduled", "assignments.worker": req.user._id })
    .populate("worksite", "name project location")
    .sort({ start: 1 });

  // The worker's site is the site of their first task, otherwise the site they are assigned to
  const site = tasks[0]?.worksite || (await Worksite.findOne({ company: company._id, workers: req.user._id, status: "Active" }));
  const weather = site ? await latestWeather(site._id) : null;
  const ready = site ? await siteReady(site._id, date) : null;
  const restriction = restrictionFor(company.rules, date);
  const inRestriction = Boolean(restriction && time >= restriction.from && time < restriction.to);

  res.json({
    date,
    time,
    site: site ? { id: site.id, name: site.name, project: site.project } : null,
    weather,
    ready,
    restriction,
    thresholds: { caution: company.rules.caution, high: company.rules.high, extreme: company.rules.extreme },
    paused: inRestriction || ["High", "Extreme"].includes(weather?.level),
    tasks: tasks.map((t) => ({
      id: t.id,
      name: t.name,
      site: { id: t.worksite.id, name: t.worksite.name },
      start: t.start,
      end: t.end,
      status: assignmentFor(t, req.user._id).status,
    })),
  });
}
