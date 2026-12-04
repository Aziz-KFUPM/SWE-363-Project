// TODO: to be implemented by Abdulrahman – FR-SV1 Manage worksites
// Fill each array with express-validator chains, like src/validators/attendance.validators.js
import { param } from "express-validator";

export const createWorksiteRules = [];
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const updateWorksiteRules = [];
