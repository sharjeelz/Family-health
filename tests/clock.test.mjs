import { test } from "node:test";
import assert from "node:assert/strict";
import { clockDigits, shortClock } from "../lib/clock.js";

const at = (h, m) => new Date(2026, 11, 17, h, m);

test("12-hour digits with no leading zero on the hour", () => {
  assert.deepEqual(clockDigits(at(7, 24)), { hour: ["7"], minute: ["2", "4"], ampm: "AM" });
  assert.deepEqual(clockDigits(at(0, 5)), { hour: ["1", "2"], minute: ["0", "5"], ampm: "AM" });
  assert.deepEqual(clockDigits(at(12, 0)), { hour: ["1", "2"], minute: ["0", "0"], ampm: "PM" });
  assert.deepEqual(clockDigits(at(13, 9)), { hour: ["1"], minute: ["0", "9"], ampm: "PM" });
  assert.deepEqual(clockDigits(at(23, 59)), { hour: ["1", "1"], minute: ["5", "9"], ampm: "PM" });
});

test("the hour changes tile count at 9→10 and 12→1", () => {
  assert.equal(clockDigits(at(9, 59)).hour.length, 1);
  assert.equal(clockDigits(at(10, 0)).hour.length, 2);
  assert.equal(clockDigits(at(12, 59)).hour.length, 2);
  assert.equal(clockDigits(at(13, 0)).hour.length, 1);
});

test("short clock for headers", () => {
  assert.equal(shortClock(at(19, 5)), "7:05 PM");
});
