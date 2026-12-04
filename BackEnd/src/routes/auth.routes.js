import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuthAllowTemp } from "../middleware/auth.js";
import { registerRules, loginRules, changePasswordRules } from "../validators/auth.validators.js";
import { register, login, logout, me, changePassword } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", registerRules, validate, register);
router.post("/login", loginRules, validate, login);
router.post("/logout", logout);
router.get("/me", requireAuthAllowTemp, me);
router.post("/change-password", requireAuthAllowTemp, changePasswordRules, validate, changePassword);

export default router;
