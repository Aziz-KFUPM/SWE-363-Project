// TODO: to be implemented by Abdulrahman – FR-SV1 Manage worksites
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – list active sites, ?search= filters by name or project
export const listWorksites = notImplemented;

// POST / – name and location required, name unique per company -> 201
export const createWorksite = notImplemented;

// GET /:id – one site with its workers
export const getWorksite = notImplemented;

// PATCH /:id – edit name, project, location, workers
export const updateWorksite = notImplemented;

// DELETE /:id – archive the site, cancel its future tasks, notify workers
export const deleteWorksite = notImplemented;
