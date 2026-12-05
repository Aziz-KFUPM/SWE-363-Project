import { body, query } from "express-validator";
import { TIME_REGEX } from "../utils/time.js";
import { calendarDate } from "./tasks.validators.js";

const threshold = (field, label) =>
  body(field, `${label} must be a whole number between 20 and 70`).isInt({ min: 20, max: 70 }).toInt();

// FR-A2: thresholds strictly increase; each company period ends on or after it starts
export const updateRulesRules = [
  query("dryRun").optional().isIn(["true", "false"]).withMessage("dryRun must be true or false"),
  threshold("caution", "Caution"),
  threshold("high", "High").bail().custom((high, { req }) => Number(req.body.caution) < high).withMessage("High must be greater than Caution"),
  threshold("extreme", "Extreme").bail().custom((extreme, { req }) => Number(req.body.high) < extreme).withMessage("Extreme must be greater than High"),
  body("restrictedPeriods", "Restricted periods must be a list of at most 10").optional().isArray({ max: 10 }),
  calendarDate(body("restrictedPeriods.*.startDate", "Enter a valid start date (YYYY-MM-DD)")),
  calendarDate(body("restrictedPeriods.*.endDate", "Enter a valid end date (YYYY-MM-DD)")).bail()
    .custom((end, { req, path }) => req.body.restrictedPeriods[Number(path.match(/\[(\d+)\]/)[1])].startDate <= end)
    .withMessage("End date must be on or after the start date"),
  body("restrictedPeriods.*.dailyStart", "Enter a valid daily start (HH:mm)").isString().bail().matches(TIME_REGEX),
  body("restrictedPeriods.*.dailyEnd", "Enter a valid daily end (HH:mm)").isString().bail().matches(TIME_REGEX).bail()
    .custom((end, { req, path }) => req.body.restrictedPeriods[Number(path.match(/\[(\d+)\]/)[1])].dailyStart < end)
    .withMessage("Daily end must be after daily start"),
];
