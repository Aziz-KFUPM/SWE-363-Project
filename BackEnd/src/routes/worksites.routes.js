import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { createWorksiteRules, idRules, searchRules, updateWorksiteRules } from "../validators/worksites.validators.js";
import { listWorksites, listWorkers, createWorksite, getWorksite, updateWorksite, deleteWorksite } from "../controllers/worksites.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), searchRules, validate, listWorksites);
router.get("/workers", requireRole("supervisor", "admin"), listWorkers);
router.post("/", requireRole("supervisor", "admin"), createWorksiteRules, validate, createWorksite);
router.get("/:id", requireRole("supervisor", "admin"), idRules, validate, getWorksite);
router.patch("/:id", requireRole("supervisor", "admin"), updateWorksiteRules, validate, updateWorksite);
router.delete("/:id", requireRole("supervisor", "admin"), idRules, validate, deleteWorksite);

export default router;
