import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

export const NOTIFICATION_TYPES = ["task", "risk", "missed-check-in", "incident", "rules"];

// FR-N1 in-app notification for one user
const notificationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  message: { type: String, required: true, maxlength: 300 },
  link: String, // front-end path such as "/incidents"
  read: { type: Boolean, default: false },
  key: { type: String, select: false }, // set by notifyOnce so the same event is never sent twice to a user
}, { timestamps: true, toJSON: jsonOptions });

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
notificationSchema.index({ user: 1, key: 1 }, { unique: true, partialFilterExpression: { key: { $type: "string" } } });

export default mongoose.model("Notification", notificationSchema);
