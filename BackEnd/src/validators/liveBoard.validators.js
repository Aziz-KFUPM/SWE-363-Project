import { query } from "express-validator";
import { calendarDate } from "./tasks.validators.js";

// FR-SV5: both filters are optional; date defaults to today in the company time zone
export const liveBoardRules = [
  query("site").optional().isString().bail().isMongoId().withMessage("Invalid site"),
  calendarDate(query("date", "Enter a valid date (YYYY-MM-DD)").optional()),
];
