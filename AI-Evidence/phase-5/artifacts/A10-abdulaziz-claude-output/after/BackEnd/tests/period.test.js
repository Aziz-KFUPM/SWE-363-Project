import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, dateRange, startOfDay } from "../src/services/period.js";

test("a Riyadh day starts at 21:00 UTC the day before", () => {
  assert.equal(startOfDay("2026-12-05", "Asia/Riyadh").toISOString(), "2026-12-04T21:00:00.000Z");
});

test("addDays crosses month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("dateRange includes the whole last day", () => {
  const range = dateRange("2026-12-01", "2026-12-05", "Asia/Riyadh");
  assert.equal(range.$gte.toISOString(), "2026-11-30T21:00:00.000Z");
  assert.equal(range.$lt.toISOString(), "2026-12-05T21:00:00.000Z");
  assert.equal(dateRange(undefined, undefined, "Asia/Riyadh"), null);
});
