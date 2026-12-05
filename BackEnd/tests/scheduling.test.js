import { test } from "node:test";
import assert from "node:assert/strict";
import Company from "../src/models/Company.js";
import Task from "../src/models/Task.js";
import Worksite from "../src/models/Worksite.js";
import WeatherReading from "../src/models/WeatherReading.js";
import { checkSlot } from "../src/services/scheduling.js";

const company = new Company({ name: "Test company" });
const worksite = new Worksite({ company: company._id, name: "Test site", location: { lat: 26.3, lng: 50.1 } });
const base = { company, worksite, date: "2099-12-05", start: "09:30", end: "11:00", workers: ["worker-id"] };

test("a slot overlapping 12:00–15:00 in the restricted season is blocked", async () => {
  const result = await checkSlot({ ...base, date: "2099-07-10", start: "11:30", end: "12:30" });
  assert.match(result.errors[0].message, /12:00–15:00 restricted period/);
});

test("the highest overlapping hour determines risk; Extreme is blocked", async (t) => {
  t.mock.method(Task, "findOne", async () => null);
  const reading = new WeatherReading({
    worksite: worksite._id,
    hourly: [
      { time: `${base.date}T09:00`, heatIndex: 35 },
      { time: `${base.date}T10:00`, heatIndex: 44 },
      { time: `${base.date}T11:00`, heatIndex: 52 },
    ],
  });
  t.mock.method(WeatherReading, "findOne", () => ({ sort: async () => reading }));
  assert.deepEqual(await checkSlot(base), { level: "High", errors: [] });
  const extreme = await checkSlot({ ...base, end: "11:30" });
  assert.equal(extreme.level, "Extreme");
  assert.equal(extreme.errors[0].status, 409);
});

test("a worker cannot be double-booked across worksites", async (t) => {
  const find = t.mock.method(Task, "findOne", async () => ({ name: "Existing task" }));
  const result = await checkSlot({ ...base, taskId: "edited-task" });
  const [filter] = find.mock.calls[0].arguments;
  assert.equal(filter.worksite, undefined);
  assert.deepEqual(filter["assignments.worker"], { $in: base.workers });
  assert.deepEqual(filter._id, { $ne: "edited-task" });
  assert.deepEqual(filter.start, { $lt: base.end });
  assert.deepEqual(filter.end, { $gt: base.start });
  assert.match(result.errors[0].message, /already has "Existing task"/);
});
