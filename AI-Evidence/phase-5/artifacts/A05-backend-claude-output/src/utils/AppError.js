// Error with an HTTP status code, turned into JSON by errorHandler
export default class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
