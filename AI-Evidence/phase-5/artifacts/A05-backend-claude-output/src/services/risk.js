// TODO: to be implemented by Abdulrahman – replace heatIndex with the full NWS formula (Rothfusz regression + adjustments) and add tests/risk.test.js
// riskLevel already works and is used by Aziz's code; keep its signature

// Simple heat index in °C from temperature (°C) and relative humidity (%)
export function heatIndex(tempC, humidity) {
  const t = tempC * 9 / 5 + 32;
  const hiF = 0.5 * (t + 61 + (t - 68) * 1.2 + humidity * 0.094);
  return Math.round(((hiF - 32) * 5) / 9);
}

// Maps a heat index to Low / Caution / High / Extreme using the company thresholds
export function riskLevel(hi, rules = { caution: 32, high: 40, extreme: 52 }) {
  if (hi >= rules.extreme) return "Extreme";
  if (hi >= rules.high) return "High";
  if (hi >= rules.caution) return "Caution";
  return "Low";
}
