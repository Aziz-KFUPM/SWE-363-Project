import { test } from "node:test";
import assert from "node:assert/strict";
import { assignmentState } from "../src/controllers/liveBoard.controller.js";

const task = { date: "2026-07-10", start: "09:00" };
const scheduled = { status: "Scheduled", breaks: [] };
const at = (time, date = "2026-07-10") => ({ date, time });

test("before the start a worker is not checked in yet (FR-SV5)", () => {
  assert.deepEqual(assignmentState(task, scheduled, at("08:40")), { state: "Not checked in", event: "Starts 09:00" });
});

test("up to 29 minutes after the start a worker is Late", () => {
  assert.deepEqual(assignmentState(task, scheduled, at("09:29")), { state: "Late", event: "Start +29 min" });
});

test("30 minutes after the start without a check-in a worker is Missed", () => {
  assert.equal(assignmentState(task, scheduled, at("09:30")).state, "Missed");
  assert.equal(assignmentState(task, scheduled, at("08:00", "2026-07-11")).state, "Missed");
});

test("a checked-in worker shows their saved status", () => {
  const onBreak = { status: "On break", checkIn: { time: "08:58" }, breaks: [{ start: "09:45" }] };
  assert.deepEqual(assignmentState(task, onBreak, at("10:00")), { state: "On break", event: "Break 09:45" });
});
