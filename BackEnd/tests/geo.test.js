import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceMeters, formatDistance, CHECK_IN_RADIUS } from "../src/services/geo.js";

test("distance to the same point is zero", () => {
  assert.equal(distanceMeters({ lat: 26.306, lng: 50.147 }, { lat: 26.306, lng: 50.147 }), 0);
});

test("a point about 1.2 km away is outside the check-in radius", () => {
  const d = distanceMeters({ lat: 26.306, lng: 50.147 }, { lat: 26.315, lng: 50.152 });
  assert.ok(d > 1000 && d < 1300, `got ${d}`);
  assert.ok(d > CHECK_IN_RADIUS);
});

test("a point about 100 m away is inside the check-in radius", () => {
  assert.ok(distanceMeters({ lat: 26.306, lng: 50.147 }, { lat: 26.3069, lng: 50.147 }) < CHECK_IN_RADIUS);
});

test("distance is formatted in m or km", () => {
  assert.equal(formatDistance(850), "850 m");
  assert.equal(formatDistance(1234), "1.2 km");
});
