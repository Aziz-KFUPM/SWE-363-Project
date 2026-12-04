// TODO: to be implemented by Abdulrahman – FR-SV4 daily checklist model (fields agreed in the plan; extend but do not rename)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";
import { DATE_REGEX } from "../utils/time.js";

const checklistSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  worksite: { type: mongoose.Schema.Types.ObjectId, ref: "Worksite", required: true },
  date: { type: String, required: true, match: DATE_REGEX },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  items: [{ _id: false, name: { type: String, required: true }, answer: { type: String, enum: ["Yes", "No"], required: true } }],
  note: { type: String, maxlength: 500 },
  ready: { type: Boolean, required: true },
  revision: { type: Number, default: 1 },
}, { timestamps: true, toJSON: jsonOptions });

checklistSchema.index({ worksite: 1, date: -1 });

export default mongoose.model("Checklist", checklistSchema);
