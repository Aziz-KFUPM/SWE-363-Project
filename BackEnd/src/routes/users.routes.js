import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createUserRules, idRules, listUsersRules, updateUserRules } from "../validators/users.validators.js";
import { listUsers, createUser, updateUser, deactivateUser } from "../controllers/users.controller.js";

// FR-A1 manage user accounts (administrators only)
const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/", listUsersRules, validate, listUsers);
router.post("/", createUserRules, validate, createUser);
router.patch("/:id", updateUserRules, validate, updateUser);
router.post("/:id/deactivate", idRules, validate, deactivateUser);

export default router;
