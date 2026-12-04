import { body, param } from "express-validator";

export const taskIdRule = param("id").isMongoId().withMessage("Invalid task id");

// FR-W2: location is optional when the device cannot provide it, then a reason is needed
export const checkInRules = [
  taskIdRule,
  body("lat").optional({ values: "null" }).isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90").toFloat(),
  body("lng").optional({ values: "null" }).isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180").toFloat(),
  body("reason", "Reason must be text of at most 300 characters").optional().isString().trim().isLength({ max: 300 }),
];

// FR-W4
export const completeRules = [
  taskIdRule,
  body("note", "Note must be text of at most 500 characters").optional().isString().trim().isLength({ max: 500 }),
];

export const incompleteRules = [
  taskIdRule,
  body("reason", "A reason is required (max 300 characters)").isString().trim().notEmpty().isLength({ max: 300 }),
];
