// TODO: to be implemented by Abdulrahman – FR-SV3 Schedule and manage tasks
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – ?site=&from=&to= for the weekly planner
export const listTasks = notImplemented;

// POST / – run checkSlot: restricted/Extreme -> 409, High without reason -> 400, notify workers, audit High
export const createTask = notImplemented;

// PATCH /:id – same checks; tasks already in progress or completed cannot move -> 409
export const updateTask = notImplemented;

// DELETE /:id – status Cancelled, notify workers
export const cancelTask = notImplemented;
