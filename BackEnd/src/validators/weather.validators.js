import { param } from "express-validator";

export const forecastRules = [param("siteId").isMongoId().withMessage("Invalid worksite id")];
