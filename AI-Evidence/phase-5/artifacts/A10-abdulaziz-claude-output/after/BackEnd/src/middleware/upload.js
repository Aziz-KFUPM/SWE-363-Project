import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import multer from "multer";
import AppError from "../utils/AppError.js";

// FR-W5: one optional JPG or PNG photo, at most 5 MB, saved under BackEnd/uploads with a random name
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
const EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png" };

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSIONS[file.mimetype]),
});

const fileFilter = (req, file, cb) => {
  if (EXTENSIONS[file.mimetype]) return cb(null, true);
  cb(new AppError(400, "Validation failed", [{ field: "photo", message: "Photo must be JPG or PNG" }]));
};

export const uploadPhoto = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single("photo");

// Error handler for the upload route: deletes the saved photo when the request fails later on
export async function discardPhotoOnError(err, req, res, next) {
  if (req.file) await fs.unlink(req.file.path).catch(() => {});
  next(err);
}
