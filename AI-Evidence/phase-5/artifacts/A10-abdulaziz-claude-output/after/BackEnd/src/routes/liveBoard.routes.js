import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { liveBoardRules } from "../validators/liveBoard.validators.js";
import { getLiveBoard } from "../controllers/liveBoard.controller.js";

// FR-SV5 monitor worker check-ins
const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), liveBoardRules, validate, getLiveBoard);

export default router;
