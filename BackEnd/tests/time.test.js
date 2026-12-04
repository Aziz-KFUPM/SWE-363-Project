import { test } from "node:test";
import assert from "node:assert/strict";
import { nowInZone, toMinutes, fromMinutes } from "../src/utils/time.js";
import { checkInWindow } from "../src/services/workday.js";

test("nowInZone converts UTC to Riyadh time", () => {
  assert.deepEqual(nowInZone("Asia/Riyadh", new Date("2026-07-10T05:42:00Z")), { date: "2026-07-10", time: "08:42" });
});

test("minutes round trip", () => {
  assert.equal(toMinutes("09:30"), 570);
  assert.equal(fromMinutes(570), "09:30");
});

test("check-in window is 30 minutes before to 60 minutes after the start (FR-W2)", () => {
  assert.deepEqual(checkInWindow("09:00"), { from: "08:30", to: "10:00" });
});
