import { Router } from "express";
import validate from "../middleware/validate.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { discardPhotoOnError, uploadPhoto } from "../middleware/upload.js";
import { addNoteRules, createIncidentRules, idRules, listIncidentsRules, updateStatusRules } from "../validators/incidents.validators.js";
import { listIncidents, createIncident, getIncident, getPhoto, addNote, updateStatus } from "../controllers/incidents.controller.js";

// FR-W5 report incident (any role) and FR-SV6 follow-up (supervisor, admin)
const router = Router();

router.use(requireAuth);
router.get("/", requireRole("supervisor", "admin"), listIncidentsRules, validate, listIncidents);
router.post("/", uploadPhoto, createIncidentRules, validate, createIncident, discardPhotoOnError);
router.get("/:id", requireRole("supervisor", "admin"), idRules, validate, getIncident);
router.get("/:id/photo", requireRole("supervisor", "admin"), idRules, validate, getPhoto);
router.post("/:id/notes", requireRole("supervisor", "admin"), addNoteRules, validate, addNote);
router.patch("/:id/status", requireRole("supervisor", "admin"), updateStatusRules, validate, updateStatus);

export default router;
