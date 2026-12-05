import Notification from "../models/Notification.js";
import User from "../models/User.js";

// FR-N1: creates one in-app notification per recipient (duplicate ids are sent once)
export async function notify(company, userIds, type, message, link) {
  const users = [...new Set(userIds.map(String))];
  if (!users.length) return;
  await Notification.insertMany(users.map((user) => ({ company, user, type, message, link })));
}

// Active supervisors of a company, the people who follow incidents, check-ins and rule changes
export async function supervisorIds(company) {
  return (await User.find({ company, role: "supervisor", status: "Active" }).select("_id")).map((u) => u._id);
}

// Like notify, but a user gets at most one notification for the same key (e.g. one missed check-in)
export async function notifyOnce(company, userIds, key, type, message, link) {
  const users = [...new Set(userIds.map(String))];
  await Promise.all(users.map((user) => Notification.updateOne(
    { user, key },
    { $setOnInsert: { company, user, key, type, message, link, read: false } },
    { upsert: true },
  ).catch((err) => { if (err.code !== 11000) throw err; }))); // two requests at once: the other one already sent it
}
