// TODO: to be implemented by Abdulrahman – FR-SV2 cached weather per site (fields agreed in the plan; extend but do not rename)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

const LEVELS = ["Low", "Caution", "High", "Extreme"];

const hourSchema = new mongoose.Schema({
  time: String, // "YYYY-MM-DDTHH:mm" in the company time zone
  temp: Number,
  humidity: Number,
  heatIndex: Number,
  level: { type: String, enum: LEVELS },
}, { _id: false });

const weatherReadingSchema = new mongoose.Schema({
  worksite: { type: mongoose.Schema.Types.ObjectId, ref: "Worksite", required: true },
  fetchedAt: { type: Date, default: Date.now },
  current: {
    temp: Number,
    humidity: Number,
    heatIndex: Number,
    level: { type: String, enum: LEVELS },
  },
  hourly: [hourSchema],
}, { toJSON: jsonOptions });

// Latest reading per site is read often (NFR-2, NFR-10)
weatherReadingSchema.index({ worksite: 1, fetchedAt: -1 });

export default mongoose.model("WeatherReading", weatherReadingSchema);
