// TODO: to be implemented by Abdulaziz – FR-W5 photo upload with multer
// - store files in BackEnd/uploads with a random file name
//   NOTE: on Vercel the disk is read-only and temporary, so saved photos would disappear.
//   Use multer.memoryStorage() and save the image in MongoDB (Buffer + mimetype on the Incident) instead.
// - accept only image/jpeg and image/png (reject others with AppError 400)
// - limits: { fileSize: 5 * 1024 * 1024 } (errorHandler already turns LIMIT_FILE_SIZE into a 400)
// - field name "photo": export const uploadPhoto = multer({ ... }).single("photo");
export const uploadPhoto = (req, res, next) => next();
