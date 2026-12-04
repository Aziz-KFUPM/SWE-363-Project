// TODO: to be implemented by Abdulaziz – FR-W5 Report incident and FR-SV6 Follow up incidents
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – ?site=&status=&from=&to=
export const listIncidents = notImplemented;

// POST / – any role; multipart with optional photo; add ref INC-xxx and weather snapshot; notify supervisors -> 201
export const createIncident = notImplemented;

// GET /:id – details with notes
export const getIncident = notImplemented;

// POST /:id/notes – add an action note
export const addNote = notImplemented;

// PATCH /:id/status – Resolved needs a 10-1000 character action note; audit
export const updateStatus = notImplemented;
