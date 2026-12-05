import { query } from "express-validator";
import { calendarDate } from "./tasks.validators.js";

// FR-SV7: a date range is required so a report always covers a known period
export const reportRules = [
  calendarDate(query("from", "Enter a valid start date (YYYY-MM-DD)")),
  calendarDate(query("to", "Enter a valid end date (YYYY-MM-DD)")).bail()
    .custom((to, { req }) => req.query.from <= to).withMessage("End date must be on or after the start date"),
  query("site").optional().isString().bail().isMongoId().withMessage("Invalid site"),
];
