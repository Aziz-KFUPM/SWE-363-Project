import { body } from "express-validator";
import { LANGUAGES } from "../models/User.js";
import { phoneField } from "./auth.validators.js";

// FR-G3: email and role cannot be changed by the user
export const updateProfileRules = [
  body("email").not().exists().withMessage("Email cannot be changed"),
  body("role").not().exists().withMessage("Role cannot be changed"),
  body("name", "Full name is required (max 100 characters)").optional().isString().trim().notEmpty().isLength({ max: 100 }),
  phoneField().optional(),
  body("language").optional().isIn(LANGUAGES).withMessage("Language must be English or Arabic"),
];
