import { body, param, query } from "express-validator";

export const idRules = [param("id").isMongoId().withMessage("Invalid id")];
export const searchRules = [query("search").optional().isString().bail().trim().isLength({ max: 100 })];

const name = () => body("name", "Site name is required (max 100 characters)").isString().bail().trim().isLength({ min: 1, max: 100 });
const coordinate = (field, limit) => body(field, `Must be a number between -${limit} and ${limit}`)
  .custom((value) => Number.isFinite(value) && Math.abs(value) <= limit);
const location = () => body("location", "Location must contain latitude and longitude").isObject({ strict: true });
const extraFields = () => [
  body("project").optional().isString().bail().trim().isLength({ max: 100 }),
  body("location.address").optional().isString().bail().trim().isLength({ max: 200 }),
  body("workers").optional().isArray(),
  body("workers.*").isString().bail().isMongoId().withMessage("Invalid worker id"),
];

export const createWorksiteRules = [
  name(), location(), coordinate("location.lat", 90), coordinate("location.lng", 180), ...extraFields(),
];
export const updateWorksiteRules = [
  ...idRules, name().optional(), location().optional(),
  coordinate("location.lat", 90).optional(), coordinate("location.lng", 180).optional(), ...extraFields(),
];
