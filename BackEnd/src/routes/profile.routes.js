import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";
import { updateProfileRules } from "../validators/profile.validators.js";
import { getProfile, updateProfile } from "../controllers/profile.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", getProfile);
router.patch("/", updateProfileRules, validate, updateProfile);

export default router;
