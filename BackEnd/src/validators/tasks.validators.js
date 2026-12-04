// TODO: to be implemented by Abdulrahman – FR-SV3 Schedule and manage tasks
// Fill each array with express-validator chains, like src/validators/attendance.validators.js
import { param } from "express-validator";

export const createTaskRules = [];
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const listTasksRules = [];
export const updateTaskRules = [];
