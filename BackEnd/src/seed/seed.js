import "../config/env.js";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Company from "../models/Company.js";
import User from "../models/User.js";
import Worksite from "../models/Worksite.js";
import WeatherReading from "../models/WeatherReading.js";
import Task from "../models/Task.js";
import Checklist from "../models/Checklist.js";
import Incident from "../models/Incident.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
import { nowInZone, toMinutes, fromMinutes } from "../utils/time.js";

// Resets the database to the same demo data the front end used in Milestone 4
if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed a production database");
  process.exit(1);
}
// this will create data auto in mongodb cluster
const PASSWORD = "HeatDemo1!";
const ZONE = "Asia/Riyadh";

const addDays = (date, n) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

await connectDB(process.env.MONGODB_URI);
const models = [Company, User, Worksite, WeatherReading, Task, Checklist, Incident, Notification, AuditLog];
await Promise.all(models.map((m) => m.deleteMany({})));
await Promise.all(models.map((m) => m.syncIndexes()));

const { date: today, time } = nowInZone(ZONE);
const now = toMinutes(time);
const soon = Math.ceil(now / 5) * 5 + 10; // first task starts in 10-15 minutes so check-in is open

const company = await Company.create({ name: "Desert Maintenance Co.", timezone: ZONE });

const passwordHash = await User.hashPassword(PASSWORD);
const user = (name, email, role, extra = {}) => ({ company: company._id, name, email, role, phone: "+966512345678", passwordHash, ...extra });
const [admin, ali, supervisor, safety, omar, fahad, yousef, hamad] = await User.create([
  user("Sara Ahmad", "admin@heatshield.test", "admin"),
  user("Ali Hassan", "worker@heatshield.test", "worker"),
  user("Khalid Omar", "supervisor@heatshield.test", "supervisor"),
  user("Noura Saleh", "safety@heatshield.test", "supervisor", { title: "Safety Officer" }),
  user("Omar Saeed", "omar@heatshield.test", "worker"),
  user("Fahad Aziz", "fahad@heatshield.test", "worker"),
  user("Yousef Sami", "yousef@heatshield.test", "worker"),
  user("Hamad Ali", "new.worker@heatshield.test", "worker", { mustChangePassword: true }),
]);

const [siteB, siteA] = await Worksite.create([
  { company: company._id, name: "Worksite B", project: "Pump Station", location: { address: "Pump Station, Dammam", lat: 26.306, lng: 50.147 }, workers: [ali._id, omar._id, fahad._id, yousef._id, hamad._id] },
  { company: company._id, name: "Worksite A", project: "Road Maintenance", location: { address: "Access road, Dammam", lat: 26.421, lng: 50.088 }, workers: [yousef._id, omar._id, fahad._id] },
]);

// Stored weather until Abdulrahman's Open-Meteo service refreshes it
const hourly = (values) => values.map(([hour, temp, humidity, heatIndex, level]) => ({ time: `${today}T${hour}`, temp, humidity, heatIndex, level }));
await WeatherReading.create([
  { worksite: siteB._id, current: { temp: 35, humidity: 42, heatIndex: 37, level: "Caution" },
    hourly: hourly([["06:00", 29, 55, 31, "Low"], ["08:00", 32, 50, 35, "Caution"], ["10:00", 35, 42, 39, "Caution"], ["12:00", 38, 38, 43, "High"], ["14:00", 39, 36, 45, "High"], ["16:00", 37, 40, 41, "High"], ["18:00", 33, 48, 36, "Caution"]]) },
  { worksite: siteA._id, current: { temp: 38, humidity: 46, heatIndex: 44, level: "High" },
    hourly: hourly([["06:00", 30, 58, 33, "Caution"], ["08:00", 34, 52, 38, "Caution"], ["10:00", 37, 46, 44, "High"], ["12:00", 40, 42, 49, "High"], ["14:00", 41, 42, 52, "Extreme"], ["16:00", 39, 44, 47, "High"], ["18:00", 35, 50, 40, "High"]]) },
]);

const base = { company: company._id, createdBy: supervisor._id };
await Task.create([
  { ...base, worksite: siteB._id, name: "Pump maintenance", instructions: "Inspect pump and record equipment issues.", date: today, start: fromMinutes(soon), end: fromMinutes(soon + 120),
    assignments: [{ worker: ali._id }, { worker: omar._id }] },
  { ...base, worksite: siteB._id, name: "Equipment inspection", instructions: "Check safety equipment and log serial numbers.", date: today, start: fromMinutes(soon + 360), end: fromMinutes(soon + 420),
    assignments: [{ worker: ali._id }] },
  { ...base, worksite: siteB._id, name: "Site inspection", instructions: "Walk the site perimeter.", date: today, start: fromMinutes(now - 90), end: fromMinutes(now - 30),
    assignments: [
      { worker: yousef._id },
      { worker: fahad._id, status: "In progress", checkIn: { time: fromMinutes(now - 85), lat: 26.315, lng: 50.152, distance: 1120, outsideRadius: true, reason: "Gate was locked, waited at the side entrance" } },
    ] },
  { ...base, worksite: siteA._id, name: "Road patching", instructions: "Patch potholes on the access road.", date: addDays(today, 1), start: "07:00", end: "10:00",
    assignments: [{ worker: yousef._id }] },
  { ...base, worksite: siteA._id, name: "Equipment inspection", instructions: "Inspect lifting equipment.", date: addDays(today, 2), start: "06:30", end: "08:30",
    assignments: [{ worker: fahad._id }] },
]);

const items = (water) => ["Drinking water", "Shaded area", "Separate rest area", "Protective equipment", "First-aid kit"].map((name, i) => ({ name, answer: i === 0 ? water : "Yes" }));
await Checklist.create([
  { company: company._id, worksite: siteB._id, date: today, submittedBy: safety._id, items: items("Yes"), ready: true, revision: 2 },
  { company: company._id, worksite: siteA._id, date: today, submittedBy: safety._id, items: items("No"), note: "Water supply needs replenishment.", ready: false },
]);

await Incident.create([
  { company: company._id, ref: "INC-017", worksite: siteB._id, reporter: ali._id, type: "Missing water or shade", description: "Drinking-water supply is empty near the rest area.", weather: { heatIndex: 42, level: "High", fetchedAt: new Date() } },
  { company: company._id, ref: "INC-016", worksite: siteA._id, reporter: yousef._id, type: "Equipment failure", description: "Compactor failed to start.", status: "Resolved", resolvedAt: new Date(),
    weather: { heatIndex: 39, level: "Caution" }, notes: [{ by: safety._id, text: "Replaced battery and tested." }] },
  { company: company._id, ref: "INC-015", worksite: siteB._id, reporter: omar._id, type: "Heat-related", description: "Worker felt dizzy, moved to shade.", status: "Resolved", resolvedAt: new Date(),
    weather: { heatIndex: 46, level: "High" }, notes: [{ by: supervisor._id, text: "Rested in shaded area, work paused." }] },
]);

const forSupervisors = (type, message, link, read = false) => [supervisor, safety].map((u) => ({ company: company._id, user: u._id, type, message, link, read }));
await Notification.create([
  ...forSupervisors("incident", "Water unavailable at Worksite B", "/incidents"),
  ...forSupervisors("missed-check-in", "Yousef missed the Site inspection check-in", "/live-board"),
  ...forSupervisors("risk", "High risk forecast for Worksite B", "/dashboard"),
  { company: company._id, user: ali._id, type: "task", message: "Task assignment changed", link: "/my-day" },
]);

console.log(`Seeded ${company.name} for ${today}. Password for every account: ${PASSWORD}`);
console.table([admin, supervisor, safety, ali, hamad].map((u) => ({ email: u.email, role: u.title || u.role, firstLogin: u.mustChangePassword })));
await mongoose.disconnect();
