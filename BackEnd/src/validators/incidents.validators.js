// TODO: to be implemented by Abdulaziz – FR-W5 Report incident and FR-SV6 Follow up incidents
// Fill each array with express-validator chains, like src/validators/attendance.validators.js
import { param } from "express-validator";

export const addNoteRules = [];
export const createIncidentRules = [];
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const listIncidentsRules = [];
export const updateStatusRules = [];
