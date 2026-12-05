import Company, { mandatoryPeriod } from "../models/Company.js";
import Task from "../models/Task.js";
import { nowInZone } from "../utils/time.js";
import { audit } from "../services/audit.js";
import { notify, supervisorIds } from "../services/notify.js";

const thresholds = (rules) => ({ caution: rules.caution, high: rules.high, extreme: rules.extreme });
const plain = (p) => ({ startDate: p.startDate, endDate: p.endDate, dailyStart: p.dailyStart, dailyEnd: p.dailyEnd });

// The national ban is fixed and read only; the company may only add periods of its own
function rulesView(company) {
  const year = nowInZone(company.timezone).date.slice(0, 4);
  return {
    ...thresholds(company.rules),
    restrictedPeriods: company.rules.restrictedPeriods.filter((p) => !p.mandatory).map(plain),
    mandatory: plain(mandatoryPeriod(year)),
  };
}

// Upcoming scheduled tasks that would fall inside any restricted period
async function conflictingTasks(company, periods) {
  const now = nowInZone(company.timezone);
  const tasks = await Task.find({
    company: company._id, status: "Scheduled",
    $or: [{ date: { $gt: now.date } }, { date: now.date, start: { $gte: now.time } }],
  }).populate("worksite", "name").sort({ date: 1, start: 1 });
  return tasks
    .filter((t) => periods.some((p) => p.startDate <= t.date && t.date <= p.endDate && t.start < p.dailyEnd && t.end > p.dailyStart))
    .map((t) => ({ id: t.id, name: t.name, date: t.date, start: t.start, end: t.end, site: t.worksite?.name }));
}

// GET /api/rules – FR-A2
export async function getRules(req, res) {
  res.json(rulesView(await Company.findById(req.user.company._id)));
}

// PUT /api/rules?dryRun=true – FR-A2: dryRun only previews the conflicts; saving notifies supervisors about them
export async function updateRules(req, res) {
  const company = await Company.findById(req.user.company._id);
  const before = rulesView(company);
  const periods = (req.body.restrictedPeriods ?? before.restrictedPeriods).map(plain);
  const year = nowInZone(company.timezone).date.slice(0, 4);
  const conflicts = await conflictingTasks(company, [...periods, mandatoryPeriod(year)]);

  if (req.query.dryRun === "true") {
    return res.json({ saved: false, rules: { ...thresholds(req.body), restrictedPeriods: periods, mandatory: before.mandatory }, conflicts });
  }

  company.rules.caution = req.body.caution;
  company.rules.high = req.body.high;
  company.rules.extreme = req.body.extreme;
  company.rules.restrictedPeriods = [...company.rules.restrictedPeriods.filter((p) => p.mandatory), ...periods];
  await company.save();

  const after = rulesView(company);
  await audit(req.user, "rules.update", { type: "Company", id: company._id }, { before, after, conflicts: conflicts.length });
  const supervisors = await supervisorIds(company._id);
  await notify(company._id, supervisors, "rules", `Safety rules updated: Caution ${after.caution} C, High ${after.high} C, Extreme ${after.extreme} C`, "/dashboard");
  if (conflicts.length) {
    await notify(company._id, supervisors, "rules", `${conflicts.length} scheduled task${conflicts.length > 1 ? "s" : ""} now fall inside a restricted period`, "/planner");
  }
  res.json({ saved: true, rules: after, conflicts });
}
