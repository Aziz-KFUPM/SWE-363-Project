import WeatherReading from "../models/WeatherReading.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import { nowInZone } from "../utils/time.js";
import { notify } from "./notify.js";
import { heatIndex, riskLevel, slotRisk } from "./risk.js";

const CACHE_MS = 30 * 60 * 1000;
const pending = new Map();
const lastAttempt = new Map();

function conditions(temp, humidity, rules) {
  if (!Number.isFinite(temp) || !Number.isFinite(humidity) || humidity < 0 || humidity > 100) {
    throw new Error("Missing temperature or humidity");
  }
  const index = heatIndex(temp, humidity);
  return { temp, humidity, heatIndex: index, level: riskLevel(index, rules) };
}

async function fetchWeather({ lat, lng }, { timezone, rules }) {
  const url = new URL(process.env.WEATHER_API_URL || "https://api.open-meteo.com/v1/forecast");
  for (const [key, value] of Object.entries({
    latitude: lat,
    longitude: lng,
    timezone,
    current: "temperature_2m,relative_humidity_2m",
    hourly: "temperature_2m,relative_humidity_2m",
    forecast_days: 2,
  })) url.searchParams.set(key, value);

  const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
  if (!response.ok) throw new Error(`Open-Meteo returned ${response.status}`);
  const { current, hourly } = await response.json();
  return {
    current: conditions(current.temperature_2m, current.relative_humidity_2m, rules),
    hourly: hourly.time.map((time, i) => ({
      time, ...conditions(hourly.temperature_2m[i], hourly.relative_humidity_2m[i], rules),
    })),
  };
}

async function notifyRiskChanges(site, company, previous, reading) {
  const { date, time } = nowInZone(company.timezone);
  const tomorrow = reading.hourly.at(-1)?.time.slice(0, 10) || date;
  const tasks = await Task.find({
    company: company._id, worksite: site._id, status: "Scheduled", date: { $gte: date, $lte: tomorrow },
  });
  const affected = tasks.filter((task) => {
    if (task.date === date && task.end <= time) return false;
    const level = slotRisk(reading.hourly, task, company.rules);
    const before = slotRisk(previous?.hourly || [], task, company.rules);
    return (level === "High" && !["High", "Extreme"].includes(before)) || (level === "Extreme" && before !== "Extreme");
  });
  if (!affected.length) return;

  const supervisors = await User.find({ company: company._id, role: "supervisor", status: "Active" }).select("_id");
  const workers = [...new Set(affected.flatMap((task) => task.assignments.map(({ worker }) => String(worker))))];
  const message = `High or Extreme heat is forecast during scheduled tasks at ${site.name}.`;
  await Promise.all([
    notify(company._id, supervisors.map(({ _id }) => _id), "risk", message, "/dashboard"),
    notify(company._id, workers, "risk", message, "/my-day"),
  ]);
}

async function loadWeather(site, company) {
  const previous = await WeatherReading.findOne({ worksite: site._id }).sort({ fetchedAt: -1 });
  const { lat, lng } = site.location;
  const sameLocation = previous?.location.lat === undefined || (previous.location.lat === lat && previous.location.lng === lng);
  const cached = sameLocation ? previous : null;
  if (cached && Date.now() - cached.fetchedAt < CACHE_MS) return { reading: cached, stale: false };

  const attempt = lastAttempt.get(site.id);
  if (attempt?.lat === lat && attempt.lng === lng && Date.now() - attempt.time < CACHE_MS) {
    return { reading: cached, stale: true };
  }
  let weather;
  try {
    weather = await fetchWeather(site.location, company);
  } catch {
    lastAttempt.set(site.id, { lat, lng, time: Date.now() });
    return { reading: cached, stale: true };
  }

  const reading = await WeatherReading.create({ worksite: site._id, location: { lat, lng }, ...weather });
  lastAttempt.delete(site.id);
  await notifyRiskChanges(site, company, cached, reading);
  return { reading, stale: false };
}

export async function getLatest(site, company) {
  if (!pending.has(site.id)) {
    pending.set(site.id, loadWeather(site, company).finally(() => pending.delete(site.id)));
  }
  return pending.get(site.id);
}
