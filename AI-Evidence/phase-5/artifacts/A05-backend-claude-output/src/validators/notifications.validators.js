// TODO: to be implemented by Abdulaziz – FR-N1 Notifications
// Fill each array with express-validator chains, like src/validators/attendance.validators.js
import { param } from "express-validator";

export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
