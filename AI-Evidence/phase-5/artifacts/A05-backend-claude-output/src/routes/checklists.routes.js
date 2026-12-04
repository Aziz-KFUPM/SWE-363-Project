// TODO: to be implemented by Abdulrahman – FR-SV4 Daily site checklist
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { listChecklistsRules, submitChecklistRules } from "../validators/checklists.validators.js";
import { listChecklists, submitChecklist } from "../controllers/checklists.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), listChecklistsRules, validate, listChecklists);
router.post("/", requireRole("supervisor", "admin"), submitChecklistRules, validate, submitChecklist);

export default router;
