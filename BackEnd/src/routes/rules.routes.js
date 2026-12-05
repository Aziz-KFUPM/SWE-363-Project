import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { updateRulesRules } from "../validators/rules.validators.js";
import { getRules, updateRules } from "../controllers/rules.controller.js";

// FR-A2 configure safety rules; supervisors may read them
const router = Router();

router.use(requireAuth);
router.get("/", requireRole("admin", "supervisor"), getRules);
router.put("/", requireRole("admin"), updateRulesRules, validate, updateRules);

export default router;
