// TODO: to be implemented by Abdulaziz – FR-A1 Manage user accounts
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – ?search=&role=
export const listUsers = notImplemented;

// POST / – temporary password sets mustChangePassword; email unique -> 201
export const createUser = notImplemented;

// PATCH /:id – change role or details
export const updateUser = notImplemented;

// POST /:id/deactivate – admins cannot deactivate themselves
export const deactivateUser = notImplemented;
