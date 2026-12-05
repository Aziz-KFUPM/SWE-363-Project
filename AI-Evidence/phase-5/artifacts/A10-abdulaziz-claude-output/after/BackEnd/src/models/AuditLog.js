import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

// NFR-11: who did which key safety action and when; entries are only ever added
const auditLogSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { type: String, required: true }, // e.g. "task.high-risk", "checklist.submit", "incident.resolve", "rules.update"
  target: { type: { type: String }, id: mongoose.Schema.Types.ObjectId },
  details: mongoose.Schema.Types.Mixed,
}, { timestamps: { createdAt: true, updatedAt: false }, toJSON: jsonOptions });

auditLogSchema.index({ company: 1, createdAt: -1 });
auditLogSchema.index({ company: 1, action: 1, createdAt: -1 });

export default mongoose.model("AuditLog", auditLogSchema);
