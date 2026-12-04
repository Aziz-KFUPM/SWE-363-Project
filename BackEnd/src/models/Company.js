import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";
import { DATE_REGEX, TIME_REGEX } from "../utils/time.js";

const restrictedPeriodSchema = new mongoose.Schema({
  startDate: { type: String, required: true, match: DATE_REGEX },
  endDate: { type: String, required: true, match: DATE_REGEX },
  dailyStart: { type: String, required: true, match: TIME_REGEX },
  dailyEnd: { type: String, required: true, match: TIME_REGEX },
  mandatory: { type: Boolean, default: false },
}, { toJSON: jsonOptions });

// Mandatory national ban on outdoor work: 15 June to 15 September, 12:00-15:00
export const mandatoryPeriod = (year) => ({ startDate: `${year}-06-15`, endDate: `${year}-09-15`, dailyStart: "12:00", dailyEnd: "15:00", mandatory: true });

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  timezone: { type: String, default: "Asia/Riyadh" },
  // Safety rules live inside the company because each company has exactly one small rule set
  rules: {
    caution: { type: Number, default: 32 },
    high: { type: Number, default: 40 },
    extreme: { type: Number, default: 52 },
    restrictedPeriods: { type: [restrictedPeriodSchema], default: () => [mandatoryPeriod(new Date().getFullYear())] },
  },
}, { timestamps: true, toJSON: jsonOptions });

export default mongoose.model("Company", companySchema);
