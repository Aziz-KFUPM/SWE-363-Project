import { mandatoryPeriod } from "../models/Company.js";
import Task from "../models/Task.js";
import { nowInZone } from "../utils/time.js";
import { getLatest } from "./weather.js";
import { slotRisk } from "./risk.js";

const pending = new Map();

// Keep overlap checks and writes in order for the same company on this server.
export async function changeSchedule(companyId, change) {
  const key = String(companyId);
  const result = (pending.get(key) || Promise.resolve()).then(change);
  const settled = result.catch(() => {});
  pending.set(key, settled);
  try {
    return await result;
  } finally {
    if (pending.get(key) === settled) pending.delete(key);
  }
}

export function restrictedPeriods(company, year) {
  return [...company.rules.restrictedPeriods, mandatoryPeriod(year)];
}

export async function checkSlot({ company, worksite, date, start, end, workers, taskId }) {
  const error = (field, message, status = 400) => ({ level: null, errors: [{ field, message, status }] });
  if (date < nowInZone(company.timezone).date) return error("date", "Date cannot be in the past");
  if (end <= start) return error("end", "End time must be after start time");

  const restricted = restrictedPeriods(company, date.slice(0, 4)).find((p) =>
    p.startDate <= date && date <= p.endDate && start < p.dailyEnd && end > p.dailyStart);
  if (restricted) {
    return error("start", `This slot overlaps the ${restricted.dailyStart}–${restricted.dailyEnd} restricted period`, 409);
  }
  const conflict = await Task.findOne({
    company: company._id, date, status: "Scheduled", "assignments.worker": { $in: workers },
    start: { $lt: end }, end: { $gt: start }, ...(taskId && { _id: { $ne: taskId } }),
  });
  if (conflict) return error("workers", `An assigned worker already has "${conflict.name}" at that time`, 409);

  const { reading } = await getLatest(worksite, company);
  const level = slotRisk(reading?.hourly || [], { date, start, end }, company.rules);
  if (level === "Extreme") {
    return { level, errors: [{ field: "start", message: "Blocked: the forecast heat index is Extreme for this slot", status: 409 }] };
  }
  return { level, errors: [] };
}
