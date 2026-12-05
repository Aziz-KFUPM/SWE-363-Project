import { param } from "express-validator";

// FR-N1
export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
