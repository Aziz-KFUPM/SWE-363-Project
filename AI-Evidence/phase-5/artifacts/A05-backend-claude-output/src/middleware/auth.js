import jwt from "jsonwebtoken";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";

const HOURS_8 = 8 * 60 * 60 * 1000;

// Sign a JWT and store it in an HttpOnly cookie (NFR-6)
export function setAuthCookie(res, user) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "8h" });
  res.cookie("token", token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: HOURS_8 });
}

export function clearAuthCookie(res) {
  res.clearCookie("token", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
}

// Loads req.user from the cookie; allowTempPassword lets first-login users reach change-password
const checkUser = (allowTempPassword) => async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) throw new AppError(401, "Please log in");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError(401, "Your session has expired, please log in again");
  }
  const user = await User.findById(payload.id).populate("company", "name timezone");
  if (!user || user.status !== "Active") throw new AppError(401, "Please log in");
  if (user.mustChangePassword && !allowTempPassword) throw new AppError(403, "Change your temporary password first");
  req.user = user;
  next();
};

export const requireAuth = checkUser(false);
export const requireAuthAllowTemp = checkUser(true);

// Only lets the listed roles through (NFR-7)
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return next(new AppError(403, "You do not have access to this action"));
  next();
};
