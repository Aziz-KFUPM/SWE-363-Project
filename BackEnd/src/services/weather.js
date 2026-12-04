// TODO: to be implemented by Abdulrahman – FR-SV2, NFR-2, NFR-10
// - getLatest(worksite): reuse the newest WeatherReading if younger than 30 min, otherwise fetch Open-Meteo
//   (process.env.WEATHER_API_URL, params: latitude, longitude, current/hourly temperature_2m + relative_humidity_2m, forecast_days=2, timezone)
// - save a new WeatherReading with heatIndex and riskLevel from ./risk.js
// - if the API fails, return the last stored reading with stale: true
// - notify supervisors and assigned workers when a site with tasks reaches High or Extreme (FR-N1, use ./notify.js)
import AppError from "../utils/AppError.js";

export async function getLatest() {
  throw new AppError(501, "Weather service not implemented yet");
}
