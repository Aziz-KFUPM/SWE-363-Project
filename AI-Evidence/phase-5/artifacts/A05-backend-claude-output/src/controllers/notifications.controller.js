// TODO: to be implemented by Abdulaziz – FR-N1 Notifications
// Replace each notImplemented with an async (req, res) handler; throw AppError for failures
import notImplemented from "../utils/notImplemented.js";

// GET / – the user's own notifications, newest first, with unread count
export const listNotifications = notImplemented;

// PATCH /:id/read – only the user's own notification
export const markRead = notImplemented;

// POST /read-all – mark every notification of the user as read
export const markAllRead = notImplemented;
