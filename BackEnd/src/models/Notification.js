// TODO: to be implemented by Abdulaziz – FR-N1 notification model (fields agreed in the plan; extend but do not rename)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

export const NOTIFICATION_TYPES = ["task", "risk", "missed-check-in", "incident", "rules"];

const notificationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type: { type: String, enum: NOTIFICATION_TYPES, required: true },
  message: { type: String, required: true, maxlength: 300 },
  link: String, // front-end path such as "/incidents"
  read: { type: Boolean, default: false },
}, { timestamps: true, toJSON: jsonOptions });

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
