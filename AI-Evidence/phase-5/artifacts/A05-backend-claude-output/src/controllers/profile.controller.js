// GET /api/profile – FR-G3
export function getProfile(req, res) {
  res.json({ user: req.user });
}

// PATCH /api/profile – FR-G3: name, phone and language only
export async function updateProfile(req, res) {
  for (const field of ["name", "phone", "language"]) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  await req.user.save();
  res.json({ message: "Profile updated", user: req.user });
}
