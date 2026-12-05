import mongoose from "mongoose";
import jsonOptions from "../utils/jsonOptions.js";

const worksiteSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  project: { type: String, trim: true, maxlength: 100 },
  location: {
    address: { type: String, trim: true, maxlength: 200 },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
  },
  workers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["Active", "Archived"], default: "Active" },
}, { timestamps: true, toJSON: jsonOptions });

// Site names are unique inside a company
worksiteSchema.index({ company: 1, name: 1 }, {
  name: "worksite_name_ci", unique: true, collation: { locale: "en", strength: 2 },
});

export default mongoose.model("Worksite", worksiteSchema);
