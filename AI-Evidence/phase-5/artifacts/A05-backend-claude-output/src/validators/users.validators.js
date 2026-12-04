// TODO: to be implemented by Abdulaziz – FR-A1 Manage user accounts
// Fill each array with express-validator chains, like src/validators/attendance.validators.js
import { param } from "express-validator";

export const createUserRules = [];
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const updateUserRules = [];
