import { body, param, query } from "express-validator";
import { DATE_REGEX, TIME_REGEX } from "../utils/time.js";

export const calendarDate = (chain) => chain.isString().bail().matches(DATE_REGEX).bail().isISO8601({ strict: true });
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const listTasksRules = [
  query("site").optional().isString().bail().isMongoId(),
  calendarDate(query("from").optional()),
  calendarDate(query("to").optional()).bail().custom((to, { req }) => !req.query.from || req.query.from <= to)
    .withMessage("End date must be on or after the start date"),
];

const requiredFields = () => [
  body("name", "Task name is required (max 100 characters)").isString().bail().trim().isLength({ min: 1, max: 100 }),
  body("worksite").isString().bail().isMongoId().withMessage("Select a valid worksite"),
  calendarDate(body("date", "Enter a valid date (YYYY-MM-DD)")),
  body("start", "Enter a valid start time").isString().bail().matches(TIME_REGEX),
  body("end", "Enter a valid end time").isString().bail().matches(TIME_REGEX),
  body("workers", "Assign at least one worker").isArray({ min: 1 }),
];
const optionalFields = () => [
  body("workers.*").isString().bail().isMongoId().withMessage("Invalid worker id"),
  body("instructions").optional().isString().bail().trim().isLength({ max: 1000 }),
  body("highRiskReason").optional().isString().bail().trim().isLength({ max: 500 }),
];

export const createTaskRules = [...requiredFields(), ...optionalFields()];
export const updateTaskRules = [...idRules, ...requiredFields().map((field) => field.optional()), ...optionalFields()];
