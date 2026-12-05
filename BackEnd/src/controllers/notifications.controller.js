import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";

// GET /api/notifications – FR-N1: the user's newest 50 notifications and the unread count
export async function listNotifications(req, res) {
  const [notifications, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ unread, notifications });
}

// PATCH /api/notifications/:id/read – another user's notification answers 404, as if it did not exist
export async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { returnDocument: "after" },
  );
  if (!notification) throw new AppError(404, "Notification not found");
  res.json(notification);
}

// POST /api/notifications/read-all
export async function markAllRead(req, res) {
  const result = await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ updated: result.modifiedCount });
}
