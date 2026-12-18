import { test } from "node:test";
import assert from "node:assert/strict";
import { ramadanInfo, nextFastEvent, alertsDue, addDays, hijriOn, clock12 } from "../lib/ramadan.js";

// Find 1 Ramadan 1448 from the same calendar the app uses, rather than
// hard-coding a date that a calendar update could move.
let first = new Date(2027, 0, 1);
while (!(hijriOn(first).month === 9 && hijriOn(first).day === 1)) first = addDays(first, 1);
const on = (dayOffset, h, m = 0) => {
  const d = addDays(first, dayOffset);
  d.setHours(h, m, 0, 0);
  return d;
};
const T = { fajr: "05:07", maghrib: "18:05" };

test("the eve: 'starts tomorrow' by day, Ramadan from Maghrib", () => {
  const day = ramadanInfo(on(-1, 12), T);
  assert.equal(day.active, false);
  assert.equal(day.eve, true);
  const evening = ramadanInfo(on(-1, 18, 30), T);
  assert.equal(evening.active, true);
  assert.equal(evening.day, 1);
  assert.equal(evening.fastDay, null); // nobody fasted today
});

test("during the month: today's fast by day, tomorrow's after Maghrib", () => {
  const noon = ramadanInfo(on(11, 12), T);
  assert.deepEqual([noon.active, noon.day, noon.fastDay], [true, 12, 12]);
  const night = ramadanInfo(on(11, 20), T);
  assert.deepEqual([night.day, night.fastDay], [13, 12]);
  assert.ok([29, 30].includes(noon.monthDays));
});

test("odd nights of the last ten, after Maghrib only", () => {
  assert.equal(ramadanInfo(on(19, 20), T).oddNight, true); // night before day 21
  assert.equal(ramadanInfo(on(19, 12), T).oddNight, false);
  assert.equal(ramadanInfo(on(20, 20), T).oddNight, false); // night before day 22
  assert.equal(ramadanInfo(on(9, 20), T).oddNight, false); // night before day 11
});

test("ends at Maghrib on the last day", () => {
  const n = ramadanInfo(on(0, 12), T).monthDays;
  assert.equal(ramadanInfo(on(n - 1, 12), T).active, true);
  assert.equal(ramadanInfo(on(n - 1, 19), T).active, false); // Eid's night
  assert.equal(ramadanInfo(on(n, 12), T).active, false); // Eid
});

test("the moon-sighting shift moves everything a day", () => {
  assert.equal(ramadanInfo(on(0, 12), { ...T, shift: 1 }).active, false);
  assert.equal(ramadanInfo(on(1, 12), { ...T, shift: 1 }).day, 1);
});

test("preview for testing", () => {
  const p = ramadanInfo(new Date(2026, 11, 18, 10), { ...T, preview: 12 });
  assert.deepEqual([p.active, p.day, p.fastDay, p.preview], [true, 12, 12, true]);
});

test("next of Sehri and Iftar", () => {
  assert.equal(nextFastEvent(on(3, 3), T).kind, "sehri");
  assert.equal(nextFastEvent(on(3, 12), T).kind, "iftar");
  const e = nextFastEvent(on(3, 20), T);
  assert.equal(e.kind, "sehri");
  assert.equal(e.at.getDate(), on(4, 5).getDate());
  assert.equal(clock12(e.at), "5:07 AM");
});

test("alerts: 30 min before Sehri, 15 before Iftar, within ten minutes, Ramadan days only", () => {
  const due = (d) => alertsDue(d, T, ramadanInfo(d, T)).map((a) => a.kind);
  assert.deepEqual(due(on(3, 4, 37)), ["sehri"]);
  assert.deepEqual(due(on(3, 4, 46)), ["sehri"]);
  assert.deepEqual(due(on(3, 4, 47)), []); // too late
  assert.deepEqual(due(on(3, 4, 36)), []); // too early
  assert.deepEqual(due(on(3, 17, 50)), ["iftar"]);
  assert.deepEqual(due(on(-1, 4, 40)), []); // the day before Ramadan
  assert.deepEqual(due(on(0, 4, 40)), ["sehri"]); // the first fast
  const keys = alertsDue(on(3, 4, 40), T, ramadanInfo(on(3, 4, 40), T)).map((a) => a.key);
  assert.equal(keys.length, 1);
  assert.match(keys[0], /^sehri-\d{4}-\d{2}-\d{2}$/);
});
