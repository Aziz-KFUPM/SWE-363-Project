import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getMyDay } from "../controllers/my.controller.js";

const router = Router();

router.get("/day", requireAuth, requireRole("worker"), getMyDay);

export default router;
