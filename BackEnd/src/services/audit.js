// TODO: to be implemented by Abdulaziz – NFR-11 (this minimal version already works so others can call it; keep the signature)
import AuditLog from "../models/AuditLog.js";

// Records a key safety action with the user and time
export async function audit(user, action, target, details) {
  await AuditLog.create({ company: user.company._id || user.company, user: user._id, action, target, details });
}
