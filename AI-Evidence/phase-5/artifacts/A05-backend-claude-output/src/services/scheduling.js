// TODO: to be implemented by Abdulrahman – FR-SV3 scheduling checks used by tasks.controller.js
// checkSlot({ company, worksite, date, start, end, workers, taskId }) returns { level, errors }:
// - end after start, date not in the past
// - overlap with any restricted period in company.rules.restrictedPeriods -> error
// - forecast level for the slot (from WeatherReading hourly) -> "Extreme" is an error, "High" needs a reason
// - a worker already assigned to another task at the same time -> error
import AppError from "../utils/AppError.js";

export async function checkSlot() {
  throw new AppError(501, "Scheduling checks not implemented yet");
}
