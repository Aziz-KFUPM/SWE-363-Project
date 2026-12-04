// TODO: to be implemented by Abdulaziz – FR-N1 (this minimal version already works so others can call it; keep the signature)
import Notification from "../models/Notification.js";

// Creates one in-app notification per recipient
export async function notify(company, userIds, type, message, link) {
  if (!userIds.length) return;
  await Notification.insertMany(userIds.map((user) => ({ company, user, type, message, link })));
}
