// TODO: to be implemented by Abdulaziz – NFR-11 audit log model (fields agreed in the plan; extend but do not rename)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

const auditLogSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true }, // e.g. "task.high-risk", "checklist.submit", "incident.resolve", "rules.update"
  target: { type: { type: String }, id: mongoose.Schema.Types.ObjectId },
  details: mongoose.Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false }, toJSON: jsonOptions });

auditLogSchema.index({ company: 1, createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
