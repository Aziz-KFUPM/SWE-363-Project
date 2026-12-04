import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jsonOptions from "../utils/jsonOptions.js";

export const ROLES = ["worker", "supervisor", "admin"];
export const LANGUAGES = ["English", "Arabic"];
export const PHONE_REGEX = /^\+9665\d{8}$/;

const userSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
  phone: { type: String, match: PHONE_REGEX },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, required: true },
  title: { type: String, trim: true, maxlength: 50 },
  language: { type: String, enum: LANGUAGES, default: "English" },
  status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  mustChangePassword: { type: Boolean, default: false },
}, {
  timestamps: true,
  toJSON: { ...jsonOptions, transform: (doc, ret) => { delete ret._id; delete ret.passwordHash; return ret; } },
});

userSchema.index({ company: 1, role: 1 });

// bcrypt with cost 10 (NFR-6)
userSchema.statics.hashPassword = (password) => bcrypt.hash(password, 10);

userSchema.methods.checkPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

export default mongoose.model("User", userSchema);
