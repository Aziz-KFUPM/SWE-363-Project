import Checklist, { checklistItems } from "../models/Checklist.js";
import Worksite from "../models/Worksite.js";
import { audit } from "../services/audit.js";
import { changeSchedule } from "../services/scheduling.js";
import AppError from "../utils/AppError.js";
import { nowInZone } from "../utils/time.js";

export async function listChecklists(req, res) {
  const company = req.user.company._id;
  const { site, date } = req.query;
  if (site && !await Worksite.exists({ _id: site, company })) throw new AppError(404, "Worksite not found");
  const filter = { company, ...(site && { worksite: site }), ...(date && { date }) };
  res.json(await Checklist.find(filter).sort({ date: -1, revision: -1 }).populate("submittedBy", "name"));
}

export async function submitChecklist(req, res) {
  const company = req.user.company._id;
  const { worksite, items, note } = req.body;
  const saved = await changeSchedule(company, async () => {
    if (!await Worksite.exists({ _id: worksite, company, status: "Active" })) throw new AppError(404, "Active worksite not found");
    const { date } = nowInZone(req.user.company.timezone);
    const day = { company, worksite, date };
    const previous = await Checklist.findOne(day).sort({ revision: -1 });
    const answers = checklistItems.map((name) => ({ name, answer: items.find((item) => item.name === name).answer }));
    const entry = await Checklist.create({
      ...day, items: answers, note, submittedBy: req.user._id,
      ready: answers.every(({ answer }) => answer === "Yes"), revision: (previous?.revision || 0) + 1,
    });
    await audit(req.user, "checklist.submit", { type: "Checklist", id: entry._id }, { ready: entry.ready, revision: entry.revision });
    return entry.populate("submittedBy", "name");
  });
  res.status(201).json(saved);
}
