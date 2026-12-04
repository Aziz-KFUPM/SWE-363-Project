// TODO: to be implemented by Abdulrahman – FR-SV1 worksite model (fields agreed in the plan; extend but do not rename)
import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

const worksiteSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  project: { type: String, trim: true, maxlength: 100 },
  location: {
    address: { type: String, trim: true },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  workers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["Active", "Archived"], default: "Active" },
}, { timestamps: true, toJSON: jsonOptions });

// Site names are unique inside a company
worksiteSchema.index({ company: 1, name: 1 }, { unique: true });

export default mongoose.model("Worksite", worksiteSchema);
