// TODO: to be implemented by Abdulaziz – FR-W5 Report incident and FR-SV6 Follow up incidents
import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadPhoto } from "../middleware/upload.js";
import { addNoteRules, createIncidentRules, idRules, listIncidentsRules, updateStatusRules } from "../validators/incidents.validators.js";
import { listIncidents, createIncident, getIncident, addNote, updateStatus } from "../controllers/incidents.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), listIncidentsRules, validate, listIncidents);
router.post("/", uploadPhoto, createIncidentRules, validate, createIncident);
router.get("/:id", requireRole("supervisor", "admin"), idRules, validate, getIncident);
router.post("/:id/notes", requireRole("supervisor", "admin"), addNoteRules, validate, addNote);
router.patch("/:id/status", requireRole("supervisor", "admin"), updateStatusRules, validate, updateStatus);

export default router;
