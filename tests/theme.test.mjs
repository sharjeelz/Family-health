import { test } from "node:test";
import assert from "node:assert/strict";
import { themeAt, resolveTheme } from "../lib/theme.js";

const at = (h, m) => new Date(2026, 11, 17, h, m);

test("day between sunrise and sunset, night outside it", () => {
  assert.equal(themeAt(at(12, 0), "06:31", "17:21"), "day");
  assert.equal(themeAt(at(6, 31), "06:31", "17:21"), "day");
  assert.equal(themeAt(at(6, 30), "06:31", "17:21"), "night");
  assert.equal(themeAt(at(17, 21), "06:31", "17:21"), "night");
  assert.equal(themeAt(at(23, 59), "06:31", "17:21"), "night");
});

test("missing or broken sun times fall back to 06:00 and 18:00", () => {
  for (const [rise, set] of [[null, null], ["", "17:00"], ["25:00", "17:00"], ["18:00", "06:00"]]) {
    assert.equal(themeAt(at(5, 59), rise, set), "night");
    assert.equal(themeAt(at(6, 0), rise, set), "day");
    assert.equal(themeAt(at(18, 0), rise, set), "night");
  }
});

test("night is off until it is switched on, except when forced", () => {
  const base = { now: at(23, 0), sunrise: "06:31", sunset: "17:21" };
  assert.equal(resolveTheme({ ...base, nightEnabled: false }), "day");
  assert.equal(resolveTheme({ ...base, nightEnabled: true }), "night");
  assert.equal(resolveTheme({ ...base, nightEnabled: false, search: "?theme=night" }), "night");
  assert.equal(resolveTheme({ ...base, nightEnabled: true, search: "?theme=day" }), "day");
  assert.equal(resolveTheme({ ...base, nightEnabled: false, search: "?theme=purple" }), "day");
});
