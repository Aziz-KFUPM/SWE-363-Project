import User from "../models/User.js";
import Worksite from "../models/Worksite.js";
import AppError from "../utils/AppError.js";
import { audit } from "../services/audit.js";

const emailTaken = () => new AppError(409, "This email is already used by another user", [{ field: "email", message: "This email is already used by another user" }]);

async function loadUser(req) {
  const user = await User.findOne({ _id: req.params.id, company: req.user.company._id });
  if (!user) throw new AppError(404, "User not found");
  return user;
}

// GET /api/users?search=&role= – FR-A1: users of the administrator's company
export async function listUsers(req, res) {
  const { search, role } = req.query;
  const filter = { company: req.user.company._id, ...(role && { role }) };
  if (search) {
    const match = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: match }, { email: match }];
  }
  res.json(await User.find(filter).sort({ status: 1, name: 1 }));
}

// POST /api/users – FR-A1: the temporary password must be changed at first login
export async function createUser(req, res) {
  const { name, email, role, title, phone, password } = req.body;
  if (await User.exists({ email })) throw emailTaken();
  const user = await User.create({
    company: req.user.company._id, name, email, role, title: title || undefined, phone: phone || undefined,
    passwordHash: await User.hashPassword(password), mustChangePassword: true,
  });
  await audit(req.user, "user.create", { type: "User", id: user._id }, { email, role });
  res.status(201).json({ message: "User created. Give the temporary password in person; it must be changed at first login.", user });
}

// PATCH /api/users/:id – name, email, role, title and phone; administrators cannot change their own role
export async function updateUser(req, res) {
  const user = await loadUser(req);
  const { email, role } = req.body;
  if (role && role !== user.role && user._id.equals(req.user._id)) {
    throw new AppError(409, "You cannot change your own role", [{ field: "role", message: "You cannot change your own role" }]);
  }
  if (email && email !== user.email && (await User.exists({ email, _id: { $ne: user._id } }))) throw emailTaken();

  const changes = {};
  for (const field of ["name", "email", "role", "title", "phone"]) {
    if (req.body[field] !== undefined) changes[field] = req.body[field];
  }
  for (const field of ["title", "phone"]) {
    if (changes[field] === "" || changes[field] === null) {
      delete changes[field];
      user[field] = undefined;
    }
  }
  user.set(changes);
  await user.save();

  // A worker who becomes a supervisor or admin no longer belongs on worksite crews
  if (changes.role && changes.role !== "worker") await Worksite.updateMany({ company: user.company, workers: user._id }, { $pull: { workers: user._id } });
  await audit(req.user, "user.update", { type: "User", id: user._id }, changes);
  res.json({ message: "User updated", user });
}

// POST /api/users/:id/deactivate – past records stay; the user can no longer log in
export async function deactivateUser(req, res) {
  const user = await loadUser(req);
  if (user._id.equals(req.user._id)) throw new AppError(409, "Administrators cannot deactivate their own account");
  if (user.status === "Inactive") throw new AppError(409, "This user is already inactive");
  user.status = "Inactive";
  await user.save();
  await Worksite.updateMany({ company: user.company, workers: user._id }, { $pull: { workers: user._id } });
  await audit(req.user, "user.deactivate", { type: "User", id: user._id }, { email: user.email });
  res.json({ message: "User deactivated", user });
}
