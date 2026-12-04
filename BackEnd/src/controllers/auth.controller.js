import Company from "../models/Company.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { setAuthCookie, clearAuthCookie } from "../middleware/auth.js";

// POST /api/auth/register – FR-G1: create the company and its first administrator
export async function register(req, res) {
  const { companyName, name, email, phone, password } = req.body;
  if (await User.exists({ email })) throw new AppError(409, "This email is already registered", [{ field: "email", message: "This email is already registered" }]);

  const company = await Company.create({ name: companyName });
  try {
    const user = await User.create({ company: company._id, name, email, phone, role: "admin", passwordHash: await User.hashPassword(password) });
    await user.populate("company", "name timezone");
    setAuthCookie(res, user);
    res.status(201).json({ message: "Registration Successful", user });
  } catch (err) {
    await Company.deleteOne({ _id: company._id }); // keep the database clean if the admin could not be created
    throw err;
  }
}

// POST /api/auth/login – FR-G2: never says which field was wrong
export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email }).select("+passwordHash").populate("company", "name timezone");
  if (!user || user.status !== "Active" || !(await user.checkPassword(req.body.password))) {
    throw new AppError(401, "Incorrect email or password");
  }
  setAuthCookie(res, user);
  res.json({ user });
}

// POST /api/auth/logout
export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

// GET /api/auth/me – used by the front end on page load
export function me(req, res) {
  res.json({ user: req.user });
}

// POST /api/auth/change-password – first login (FR-G2) and profile (FR-G3)
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!(await user.checkPassword(req.body.currentPassword))) {
    throw new AppError(400, "Validation failed", [{ field: "currentPassword", message: "Current password is incorrect" }]);
  }
  user.passwordHash = await User.hashPassword(req.body.newPassword);
  user.mustChangePassword = false;
  await user.save();
  res.json({ message: "Password updated" });
}
