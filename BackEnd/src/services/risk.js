// NWS heat index calculation uses Fahrenheit internally and returns whole degrees Celsius.
export function heatIndex(tempC, humidity) {
  const t = tempC * 9 / 5 + 32;
  const r = humidity;
  const simple = 0.5 * (t + 61 + (t - 68) * 1.2 + r * 0.094);
  let index = (simple + t) / 2;
  if (index >= 80) {
    index = -42.379 + 2.04901523 * t + 10.14333127 * r - 0.22475541 * t * r
      - 0.00683783 * t ** 2 - 0.05481717 * r ** 2 + 0.00122874 * t ** 2 * r
      + 0.00085282 * t * r ** 2 - 0.00000199 * t ** 2 * r ** 2;
    if (r < 13 && t >= 80 && t <= 112) {
      index -= (13 - r) / 4 * Math.sqrt((17 - Math.abs(t - 95)) / 17);
    }
    if (r > 85 && t >= 80 && t <= 87) {
      index += (r - 85) / 10 * (87 - t) / 5;
    }
  }
  return Math.round((index - 32) * 5 / 9);
}

// Maps a heat index to Low / Caution / High / Extreme using the company thresholds
export function riskLevel(hi, rules = { caution: 32, high: 40, extreme: 52 }) {
  if (hi >= rules.extreme) return "Extreme";
  if (hi >= rules.high) return "High";
  if (hi >= rules.caution) return "Caution";
  return "Low";
}

export function slotRisk(hourly, { date, start, end }, rules) {
  const hours = hourly.filter(({ time }) =>
    time.startsWith(`${date}T`) && time.slice(11, 13) >= start.slice(0, 2) && time.slice(11, 16) < end);
  return hours.length ? riskLevel(Math.max(...hours.map((hour) => hour.heatIndex)), rules) : null;
}
