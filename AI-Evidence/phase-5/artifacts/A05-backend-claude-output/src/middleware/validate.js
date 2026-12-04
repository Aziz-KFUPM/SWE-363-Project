import { validationResult } from "express-validator";
import AppError from "../utils/AppError.js";

// Runs after express-validator chains and returns 400 with one message per field
export default function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError(400, "Validation failed", details));
}
