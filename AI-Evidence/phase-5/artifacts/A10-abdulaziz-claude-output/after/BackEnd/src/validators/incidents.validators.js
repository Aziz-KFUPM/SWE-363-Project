import { body, param, query } from "express-validator";
import { INCIDENT_TYPES } from "../models/Incident.js";
import { calendarDate } from "./tasks.validators.js";

export const idRules = [param("id").isMongoId().withMessage("Invalid id")];

const noteText = (field, min) =>
  body(field, `Enter the action taken (${min}-1000 characters)`).isString().bail().trim().isLength({ min, max: 1000 });

// FR-W5: multipart fields arrive as text; an empty task means "no task"
export const createIncidentRules = [
  body("worksite").isString().bail().isMongoId().withMessage("Select a valid worksite"),
  body("task").optional({ values: "falsy" }).isString().bail().isMongoId().withMessage("Select a valid task"),
  body("type").isIn(INCIDENT_TYPES).withMessage("Select an incident type"),
  body("description", "Description is required (max 1000 characters)").isString().bail().trim().isLength({ min: 1, max: 1000 }),
];

// FR-SV6 filters
export const listIncidentsRules = [
  query("site").optional().isString().bail().isMongoId().withMessage("Invalid site"),
  query("status").optional().isIn(["Open", "In review", "Resolved"]).withMessage("Status must be Open, In review or Resolved"),
  calendarDate(query("from", "Enter a valid start date (YYYY-MM-DD)").optional()),
  calendarDate(query("to", "Enter a valid end date (YYYY-MM-DD)").optional()).bail()
    .custom((to, { req }) => !req.query.from || req.query.from <= to).withMessage("End date must be on or after the start date"),
];

export const addNoteRules = [...idRules, noteText("text", 1)];

// Resolving needs a 10-1000 character action note; In review may carry an optional note
export const updateStatusRules = [
  ...idRules,
  body("status").isIn(["In review", "Resolved"]).withMessage("Status must be In review or Resolved"),
  body("note").if(body("status").equals("Resolved")).custom((v) => v !== undefined).withMessage("Enter the action taken (10-1000 characters)"),
  noteText("note", 10).optional(),
];
