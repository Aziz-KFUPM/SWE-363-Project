import { test } from "node:test";
import assert from "node:assert/strict";
import { heatIndex, riskLevel } from "../src/services/risk.js";

test("heat index matches NWS values at moderate and high temperatures", () => {
  assert.equal(heatIndex(20, 50), 20);
  assert.equal(heatIndex(35, 42), 38);
  assert.equal(heatIndex(35, 10), 32);
  assert.equal(heatIndex(30, 90), 41);
});

test("risk levels include each threshold and respect company settings", () => {
  assert.deepEqual([31, 32, 40, 52].map((value) => riskLevel(value)), ["Low", "Caution", "High", "Extreme"]);
  assert.equal(riskLevel(40, { caution: 35, high: 45, extreme: 55 }), "Caution");
});
