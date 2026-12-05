import { body, query } from "express-validator";
import { checklistItems } from "../models/Checklist.js";
import { calendarDate } from "./tasks.validators.js";

export const listChecklistsRules = [
  query("site").optional().isString().bail().isMongoId(),
  calendarDate(query("date").optional()),
];
export const submitChecklistRules = [
  body("worksite").isString().bail().isMongoId(),
  body("items", "Answer each checklist item exactly once").isArray({ min: checklistItems.length, max: checklistItems.length }).bail()
    .custom((items) => checklistItems.every((name) => items.some((item) => item?.name === name))),
  body("items.*.answer", "Choose Yes or No").isString().bail().isIn(["Yes", "No"]),
  body("note", "Note must be text of at most 500 characters").optional().isString().bail().trim().isLength({ max: 500 }),
];
