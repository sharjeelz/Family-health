// What the rotating strip on Home shows, in order: the ayah of the day, the
// next birthday or anniversary, today's reminders, and the coming Islamic
// occasion. Cards with nothing to show are left out.
import { ayahOfDay } from "./ayat.js";
import { upcomingBirthdays, upcomingAnniversaries } from "./birthdays.js";
import { nextHijriEvents } from "./hijriEvents.js";

export const STRIP_INTERVAL_MS = 15000;

const WEEKDAY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

// Reminders that belong to today: not done, and either untimed (an open to-do),
// daily, on today's weekday, or a one-off due today. Timed ones in time order,
// untimed after them. Tolerates whatever is in localStorage.
export function remindersForToday(items, now) {
  if (!Array.isArray(items)) return [];
  const today = now.toDateString();
  return items
    .filter((r) => r && typeof r.text === "string" && r.text.trim() && !r.done)
    .filter((r) => {
      if (!r.time) return true;
      if (r.repeat === "daily") return true;
      if (r.repeat in WEEKDAY) return WEEKDAY[r.repeat] === now.getDay();
      if (r.repeat === "once") return typeof r.due === "number" && new Date(r.due).toDateString() === today;
      return false;
    })
    .sort((a, b) => (a.time ? 0 : 1) - (b.time ? 0 : 1) || String(a.time).localeCompare(String(b.time)));
}

export function buildStripCards({ now, reminders = [] }) {
  const cards = [];

  const ayah = ayahOfDay(now);
  if (ayah) cards.push({ kind: "ayah", ayah });

  // Birthdays before anniversaries on the same day: the sort is stable.
  const people = [
    ...upcomingBirthdays(now).map((p) => ({ ...p, occasion: "birthday" })),
    ...upcomingAnniversaries(now).map((p) => ({ ...p, occasion: "anniversary" })),
  ].sort((a, b) => a.daysAway - b.daysAway);
  if (people.length) cards.push({ kind: "birthday", person: people[0] });

  const today = remindersForToday(reminders, now);
  if (today.length) cards.push({ kind: "reminders", items: today });

  const occasion = nextHijriEvents(now, 1)[0];
  if (occasion) cards.push({ kind: "occasion", occasion });

  return cards;
}

// A card that holds the strip all day: one marked `pin` (Ramadan's eve, a
// possible Laylat al-Qadr), a family birthday or anniversary today, or an Eid
// today or tomorrow. Returns its index, or -1.
export function pinnedIndex(cards) {
  const p = cards.findIndex((c) => c.pin);
  if (p !== -1) return p;
  const b = cards.findIndex((c) => c.kind === "birthday" && c.person.daysAway === 0);
  if (b !== -1) return b;
  return cards.findIndex(
    (c) => c.kind === "occasion" && /^Eid/.test(c.occasion.name) && c.occasion.daysAway <= 1
  );
}
