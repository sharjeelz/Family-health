// Ramadan: whether it is on, which day it is, what comes next, and when the
// alerts are due. Pure (tests/ramadan.test.mjs); used by the tablet and by the
// server's alerts alike, so both agree.
//
// The Islamic day starts at Maghrib, so after Maghrib the *next* day's fast is
// the one coming up: Ramadan mode starts at Maghrib on the eve of 1 Ramadan
// (the first Taraweeh) and ends at Maghrib on the last day, when Eid's night
// begins. `shift` (+1 / -1) moves every date a day when the moon sighting
// differs from the Umm al-Qura calendar.
import { hijriParts } from "./hijriEvents.js";

const DAY_MS = 86400000;

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export function addDays(d, n) {
  const x = startOfDay(d);
  x.setDate(x.getDate() + n);
  return x;
}

// "HH:MM" on the calendar day of `day` → a Date, or null.
export function at(day, hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
  if (!m) return null;
  const d = startOfDay(day);
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}

// The Hijri date of a calendar day, after the moon-sighting shift.
export const hijriOn = (day, shift = 0) => hijriParts(addDays(day, -shift));

const afterMaghrib = (now, maghrib) => {
  const m = at(now, maghrib);
  return m ? now >= m : false;
};

// Everything the screens need to know about Ramadan right now.
//   active    Ramadan mode is on
//   eve       the day before 1 Ramadan, before Maghrib ("starts tomorrow")
//   day       the fast coming up or under way (1..monthDays)
//   fastDay   today's daytime fast, by the calendar day (null outside Ramadan)
//   monthDays 29 or 30
//   year      Hijri year
//   oddNight  tonight (after Maghrib) is an odd night of the last ten
export function ramadanInfo(now, { maghrib = null, shift = 0, preview = null } = {}) {
  if (preview) {
    const day = Math.min(30, Math.max(1, Number(preview)));
    return { active: true, eve: false, day, fastDay: day, monthDays: 30, year: hijriOn(now, shift).year, oddNight: false, preview: true };
  }
  const evening = afterMaghrib(now, maghrib);
  const today = hijriOn(now, shift);
  const coming = evening ? hijriOn(addDays(now, 1), shift) : today;

  const fastDay = today.month === 9 ? today.day : null;
  const tomorrow = hijriOn(addDays(now, 1), shift);
  const eve = !evening && tomorrow.month === 9 && tomorrow.day === 1;

  if (coming.month !== 9) {
    return { active: false, eve, day: null, fastDay, monthDays: null, year: tomorrow.month === 9 ? tomorrow.year : today.year, oddNight: false };
  }

  // Count the month: 30 days if the 30th is still Ramadan.
  const firstDay = addDays(evening ? addDays(now, 1) : now, -(coming.day - 1));
  const monthDays = hijriOn(addDays(firstDay, 29), shift).month === 9 ? 30 : 29;

  return {
    active: true,
    eve: false,
    day: coming.day,
    fastDay,
    monthDays,
    year: coming.year,
    oddNight: evening && coming.day >= 21 && coming.day % 2 === 1,
  };
}

// The next of Sehri ending (Fajr) and Iftar (Maghrib).
export function nextFastEvent(now, { fajr, maghrib }) {
  const f = at(now, fajr);
  const m = at(now, maghrib);
  if (!f || !m) return null;
  if (now < f) return { kind: "sehri", at: f };
  if (now < m) return { kind: "iftar", at: m };
  return { kind: "sehri", at: new Date(f.getTime() + DAY_MS) };
}

export const SEHRI_LEAD_MIN = 30;
export const IFTAR_LEAD_MIN = 15;
const WINDOW_MS = 10 * 60 * 1000;

// Alerts due now, each with a key unique to its day so it is sent once. Only
// on a day that is itself a Ramadan fast. A missed minute is caught up within
// ten minutes, never later.
export function alertsDue(now, { fajr, maghrib }, info) {
  if (!info || !info.fastDay || info.preview) return [];
  const pad = (n) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; // local, not UTC
  const due = [];
  for (const [kind, time, lead] of [
    ["sehri", fajr, SEHRI_LEAD_MIN],
    ["iftar", maghrib, IFTAR_LEAD_MIN],
  ]) {
    const t = at(now, time);
    if (!t) continue;
    const from = t.getTime() - lead * 60000;
    if (now.getTime() >= from && now.getTime() < from + WINDOW_MS) due.push({ kind, at: t, key: `${kind}-${date}` });
  }
  return due;
}

// "4:47 AM"
export function clock12(d) {
  const h = d.getHours();
  return `${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
