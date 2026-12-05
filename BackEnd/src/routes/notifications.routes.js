import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { idRules } from "../validators/notifications.validators.js";
import { listNotifications, markRead, markAllRead } from "../controllers/notifications.controller.js";

// FR-N1: every user sees and updates only their own notifications
const router = Router();

router.use(requireAuth);
router.get("/", listNotifications);
router.patch("/:id/read", idRules, validate, markRead);
router.post("/read-all", markAllRead);

export default router;
