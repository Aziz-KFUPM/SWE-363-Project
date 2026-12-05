import { body, param, query } from "express-validator";
import { ROLES } from "../models/User.js";
import { emailField, phoneField, strongPassword } from "./auth.validators.js";

export const idRules = [param("id").isMongoId().withMessage("Invalid id")];

const nameField = () => body("name", "Full name is required (max 100 characters)").isString().bail().trim().isLength({ min: 1, max: 100 });
const roleField = () => body("role").isIn(ROLES).withMessage("Role must be worker, supervisor or admin");
// Title such as "Safety Officer"; an empty string removes it
const titleField = () => body("title", "Title must be text of at most 50 characters").optional({ values: "null" }).isString().bail().trim().isLength({ max: 50 });

export const listUsersRules = [
  query("search", "Search must be text of at most 100 characters").optional().isString().bail().isLength({ max: 100 }),
  query("role").optional().isIn(ROLES).withMessage("Role must be worker, supervisor or admin"),
];

// FR-A1: the password is temporary and must be changed at first login
export const createUserRules = [
  nameField(),
  emailField(),
  roleField(),
  titleField(),
  phoneField().optional({ values: "falsy" }),
  strongPassword("password"),
];

export const updateUserRules = [
  ...idRules,
  body("password").not().exists().withMessage("Passwords cannot be changed here"),
  body("status").not().exists().withMessage("Use the deactivate action to change the status"),
  nameField().optional(),
  emailField().optional(),
  roleField().optional(),
  titleField(),
  phoneField().optional({ values: "falsy" }),
];
