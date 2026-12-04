import mongoose from "mongoose";

// Turns every error into { error: { message, details } } with the right status code
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    status = 409;
    message = `This ${Object.keys(err.keyValue || {}).join(", ") || "value"} is already in use`;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Request body is not valid JSON";
  } else if (err.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Photo must be 5 MB or smaller" : err.message;
  }

  if (status >= 500) {
    console.error(err);
    message = "Something went wrong on the server";
    details = undefined;
  }
  res.status(status).json({ error: { message, ...(details && { details }) } });
}
