// TODO: to be implemented by Abdulrahman – FR-SV2 Weather-risk dashboard
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { forecastRules } from "../validators/weather.validators.js";
import { getDashboard, getForecast, refreshWeather } from "../controllers/weather.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), getDashboard);
router.get("/:siteId/forecast", requireRole("supervisor", "admin"), forecastRules, validate, getForecast);
router.post("/refresh", requireRole("supervisor", "admin"), refreshWeather);

export default router;
