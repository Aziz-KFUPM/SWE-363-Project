// TODO: to be implemented by Abdulaziz – FR-SV5 Monitor worker check-ins
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { liveBoardRules } from "../validators/liveBoard.validators.js";
import { getLiveBoard } from "../controllers/liveBoard.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), liveBoardRules, validate, getLiveBoard);

export default router;
