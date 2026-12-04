// TODO: to be implemented by Abdulaziz – FR-N1 Notifications
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { idRules } from "../validators/notifications.validators.js";
import { listNotifications, markRead, markAllRead } from "../controllers/notifications.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", listNotifications);
router.patch("/:id/read", idRules, validate, markRead);
router.post("/read-all", markAllRead);

export default router;
