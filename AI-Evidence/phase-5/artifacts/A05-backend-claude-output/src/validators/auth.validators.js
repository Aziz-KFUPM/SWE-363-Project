import { body } from "express-validator";
import { PHONE_REGEX } from "../models/User.js";

const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
const PASSWORD_MSG = "Password must be 8-64 characters with an uppercase letter, a lowercase letter and a digit";

export const strongPassword = (field) => body(field, PASSWORD_MSG).isString().matches(STRONG);
export const matchesField = (field, other) =>
  body(field, "Passwords do not match").custom((value, { req }) => value === req.body[other]);
export const emailField = (field = "email") =>
  body(field, "Enter a valid email address").isString().trim().toLowerCase().isEmail();
export const phoneField = (field = "phone") =>
  body(field, "Use the Saudi mobile format +9665XXXXXXXX").isString().trim().matches(PHONE_REGEX);

// FR-G1
export const registerRules = [
  body("companyName", "Company name is required (max 100 characters)").isString().trim().notEmpty().isLength({ max: 100 }),
  body("name", "Administrator name is required (max 100 characters)").isString().trim().notEmpty().isLength({ max: 100 }),
  emailField(),
  phoneField(),
  strongPassword("password"),
  matchesField("confirmPassword", "password"),
];

// FR-G2
export const loginRules = [
  body("email", "Email is required").isString().trim().toLowerCase().notEmpty(),
  body("password", "Password is required").isString().notEmpty(),
];

// FR-G2 first login and FR-G3 password change
export const changePasswordRules = [
  body("currentPassword", "Current password is required").isString().notEmpty(),
  strongPassword("newPassword"),
  matchesField("confirmPassword", "newPassword"),
];
