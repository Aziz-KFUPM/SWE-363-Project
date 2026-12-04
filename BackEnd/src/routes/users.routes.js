// TODO: to be implemented by Abdulaziz – FR-A1 Manage user accounts
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createUserRules, idRules, updateUserRules } from "../validators/users.validators.js";
import { listUsers, createUser, updateUser, deactivateUser } from "../controllers/users.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("admin"), listUsers);
router.post("/", requireRole("admin"), createUserRules, validate, createUser);
router.patch("/:id", requireRole("admin"), updateUserRules, validate, updateUser);
router.post("/:id/deactivate", requireRole("admin"), idRules, validate, deactivateUser);

export default router;
