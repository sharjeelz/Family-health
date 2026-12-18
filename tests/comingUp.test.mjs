import { test } from "node:test";
import assert from "node:assert/strict";
import { comingUp } from "../lib/comingUp.js";
import { hijriArabic, arabicDigits, formatHijriArabic } from "../lib/hijriEvents.js";

const NOW = new Date(2026, 11, 18, 9, 0); // Friday 18 December 2026

test("birthdays, anniversaries and occasions together, soonest first", () => {
  const list = comingUp(NOW);
  const days = list.map((x) => x.daysAway);
  assert.deepEqual(days, [...days].sort((a, b) => a - b));
  assert.equal(list[0].name, "Zainab");
  assert.equal(list[0].kind, "birthday");
  assert.equal(list[0].daysAway, 1);
  assert.equal(list[0].date.getDate(), 19);
  for (const kind of ["birthday", "anniversary", "occasion"]) assert.ok(list.some((x) => x.kind === kind), kind);
});

test("the four added occasions are there, with their Hijri dates", () => {
  const names = comingUp(NOW).filter((x) => x.kind === "occasion").map((x) => x.name);
  for (const n of ["Isra wal-Mi'raj", "Shab-e-Barat", "Laylat al-Qadr", "Ashura", "Ramadan"]) assert.ok(names.includes(n), n);
  const isra = comingUp(NOW).find((x) => x.name === "Isra wal-Mi'raj");
  assert.deepEqual([isra.hijri.day, isra.hijri.month], [27, 7]);
});

test("someone's day today comes first, at zero days", () => {
  const list = comingUp(new Date(2026, 11, 19, 8, 0));
  assert.equal(list[0].name, "Zainab");
  assert.equal(list[0].daysAway, 0);
});

test("Hijri dates in Arabic, with Arabic numerals", () => {
  assert.equal(arabicDigits(1448), "١٤٤٨");
  assert.equal(hijriArabic({ day: 9, month: 7, year: 1448 }), "٩ رجب ١٤٤٨ هـ");
  assert.equal(hijriArabic({ day: 1, month: 9, year: 1448 }, { suffix: false }), "١ رمضان ١٤٤٨");
  assert.equal(hijriArabic({ day: 1, month: 13, year: 1448 }), null);
  assert.equal(formatHijriArabic(NOW), "٩ رجب ١٤٤٨ هـ");
});
