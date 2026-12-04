// TODO: to be implemented by Abdulrahman – FR-SV2 Weather-risk dashboard
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – latest reading per active site + readiness from today's checklist
export const getDashboard = notImplemented;

// GET /:siteId/forecast – hourly today and tomorrow with level per hour
export const getForecast = notImplemented;

// POST /refresh – force refresh; on API failure return stored data with stale: true
export const refreshWeather = notImplemented;
