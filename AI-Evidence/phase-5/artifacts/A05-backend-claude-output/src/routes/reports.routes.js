// TODO: to be implemented by Abdulaziz – FR-SV7 Compliance reports
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { reportRules } from "../validators/reports.validators.js";
import { getReport } from "../controllers/reports.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), reportRules, validate, getReport);

export default router;
