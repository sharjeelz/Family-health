// Everything coming up for the family, soonest first: birthdays, wedding
// anniversaries and Islamic occasions, for Reminders → Coming up. Pure.
import { upcomingBirthdays, upcomingAnniversaries } from "./birthdays.js";
import { nextHijriEvents } from "./hijriEvents.js";


// The calendar day `days` after `now`'s day.
function dayAfter(now, days) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

export function comingUp(now = new Date(), { withinDays = 400 } = {}) {
  const people = [
    ...upcomingBirthdays(now).map((p) => ({ ...p, kind: "birthday" })),
    ...upcomingAnniversaries(now).map((p) => ({ ...p, kind: "anniversary" })),
  ].map((p) => ({
    kind: p.kind,
    name: p.name,
    photo: p.photo || null,
    pos: p.pos || null,
    daysAway: p.daysAway,
    date: dayAfter(now, p.daysAway),
    hijri: null,
  }));

  const occasions = nextHijriEvents(now, 20).map((e) => ({
    kind: "occasion",
    name: e.name,
    photo: null,
    pos: null,
    daysAway: e.daysAway,
    date: dayAfter(now, e.daysAway),
    hijri: e.hijri,
  }));

  // Soonest first; on the same day, family before occasions (the sort is stable).
  return [...people, ...occasions]
    .filter((x) => x.daysAway <= withinDays)
    .sort((a, b) => a.daysAway - b.daysAway);
}

