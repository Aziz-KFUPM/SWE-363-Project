import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { taskIdRule, checkInRules, completeRules, incompleteRules } from "../validators/attendance.validators.js";
import { getTask, checkIn, startBreak, endBreak, complete, incomplete } from "../controllers/attendance.controller.js";

// Worker actions on a single task (mounted on /api/tasks next to tasks.routes.js)
const router = Router();

router.use(requireAuth);
router.get("/:id", taskIdRule, validate, getTask);
router.post("/:id/check-in", requireRole("worker"), checkInRules, validate, checkIn);
router.post("/:id/breaks/start", requireRole("worker"), taskIdRule, validate, startBreak);
router.post("/:id/breaks/end", requireRole("worker"), taskIdRule, validate, endBreak);
router.post("/:id/complete", requireRole("worker"), completeRules, validate, complete);
router.post("/:id/incomplete", requireRole("worker"), incompleteRules, validate, incomplete);

export default router;
