// TODO: to be implemented by Abdulrahman – FR-SV3 task model (fields agreed in the plan; extend but do not rename, Aziz's check-in code uses assignments)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";
import { DATE_REGEX, TIME_REGEX } from "../utils/time.js";

export const ASSIGNMENT_STATUSES = ["Scheduled", "In progress", "On break", "Completed", "Incomplete", "Missed"];

const breakSchema = new mongoose.Schema({
  start: { type: String, match: TIME_REGEX, required: true },
  end: { type: String, match: TIME_REGEX },
}, { _id: false });

// One assignment per worker so every worker has their own status on the task
const assignmentSchema = new mongoose.Schema({
  worker: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ASSIGNMENT_STATUSES, default: "Scheduled" },
  checkIn: {
    time: { type: String, match: TIME_REGEX },
    lat: Number,
    lng: Number,
    distance: Number,
    outsideRadius: Boolean,
    reason: { type: String, maxlength: 300 },
  },
  breaks: [breakSchema],
  completedAt: { type: String, match: TIME_REGEX },
  note: { type: String, maxlength: 500 },
  incompleteReason: { type: String, maxlength: 300 },
}, { _id: false });

const taskSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  worksite: { type: mongoose.Schema.Types.ObjectId, ref: "Worksite", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  instructions: { type: String, trim: true, maxlength: 1000 },
  date: { type: String, required: true, match: DATE_REGEX },
  start: { type: String, required: true, match: TIME_REGEX },
  end: { type: String, required: true, match: TIME_REGEX },
  status: { type: String, enum: ["Scheduled", "Cancelled"], default: "Scheduled" },
  forecastLevel: { type: String, enum: ["Low", "Caution", "High", "Extreme"] },
  highRiskReason: { type: String, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  assignments: [assignmentSchema],
}, { timestamps: true, toJSON: jsonOptions });

taskSchema.index({ company: 1, worksite: 1, date: 1 });
taskSchema.index({ "assignments.worker": 1, date: 1 });

export default mongoose.model("Task", taskSchema);
