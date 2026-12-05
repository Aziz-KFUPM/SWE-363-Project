import Company from "../models/Company.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { nowInZone } from "../utils/time.js";
import { getLatest } from "../services/weather.js";
import { riskLevel } from "../services/risk.js";
import { restrictionFor, siteReady } from "../services/workday.js";
import { restrictedPeriods } from "../services/scheduling.js";

const rate = (conditions, rules) => ({ ...conditions, level: riskLevel(conditions.heatIndex, rules) });

export async function getDashboard(req, res) {
  const company = await Company.findById(req.user.company._id);
  const { date } = nowInZone(company.timezone);
  const sites = await Worksite.find({ company: company._id, status: "Active" }).sort({ name: 1 });
  const cards = await Promise.all(sites.map(async (site) => {
    const [{ reading, stale }, ready] = await Promise.all([getLatest(site, company), siteReady(site._id, date)]);
    return {
      site: { id: site.id, name: site.name },
      current: reading ? rate(reading.current.toObject(), company.rules) : null,
      fetchedAt: reading?.fetchedAt || null,
      ready,
      stale,
    };
  }));
  const restriction = restrictionFor({ restrictedPeriods: restrictedPeriods(company, date.slice(0, 4)) }, date);
  res.json({ date, restriction, sites: cards, stale: cards.some((card) => card.stale) });
}

export async function getForecast(req, res) {
  const company = await Company.findById(req.user.company._id);
  const site = await Worksite.findOne({ _id: req.params.siteId, company: company._id, status: "Active" });
  if (!site) throw new AppError(404, "Active worksite not found");
  const { reading, stale } = await getLatest(site, company);
  const { date } = nowInZone(company.timezone);
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const tomorrow = next.toISOString().slice(0, 10);
  const hourly = (reading?.hourly || []).filter(({ time }) => time.slice(0, 10) >= date && time.slice(0, 10) <= tomorrow);
  res.json({
    worksite: site.id,
    date,
    hourly: hourly.map((hour) => rate(hour.toObject(), company.rules)),
    fetchedAt: reading?.fetchedAt || null,
    restrictedPeriods: restrictedPeriods(company, date.slice(0, 4)),
    stale,
  });
}

export const refreshWeather = getDashboard;
