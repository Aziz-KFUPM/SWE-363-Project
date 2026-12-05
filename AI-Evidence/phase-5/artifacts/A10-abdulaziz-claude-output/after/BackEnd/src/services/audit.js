import AuditLog from "../models/AuditLog.js";

// NFR-11: records a key safety action with the user and time
export async function audit(user, action, target, details) {
  await AuditLog.create({ company: user.company._id || user.company, user: user._id, action, target, details });
}
