import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

export const INCIDENT_TYPES = ["Heat-related", "Injury", "Equipment failure", "Missing water or shade", "Other"];
export const INCIDENT_STATUSES = ["Open", "In review", "Resolved"];

// FR-W5 report and FR-SV6 follow-up; notes are append-only so the history is kept
const incidentSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  ref: { type: String, required: true, match: /^INC-\d{3,}$/ }, // e.g. "INC-018"
  worksite: { type: mongoose.Schema.Types.ObjectId, ref: "Worksite", required: true },
  task: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: INCIDENT_TYPES, required: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  photo: { path: String, mimetype: String, size: Number },
  weather: { heatIndex: Number, level: String, fetchedAt: Date },
  status: { type: String, enum: INCIDENT_STATUSES, default: "Open" },
  notes: [{
    _id: false,
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    text: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: INCIDENT_STATUSES }, // status set together with this note, if any
    at: { type: Date, default: Date.now },
  }],
  resolvedAt: Date,
}, { timestamps: true, toJSON: jsonOptions });

incidentSchema.index({ company: 1, status: 1, createdAt: -1 });
incidentSchema.index({ company: 1, worksite: 1, createdAt: -1 });
incidentSchema.index({ company: 1, ref: 1 }, { unique: true });

export default mongoose.model("Incident", incidentSchema);
