import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStripCards, pinnedIndex, remindersForToday } from "../lib/homeStrip.js";
import { nextHijriEvents } from "../lib/hijriEvents.js";

const day = (y, mo, d, h = 9) => new Date(y, mo - 1, d, h, 0);

test("cards come in order and empty ones are skipped", () => {
  const cards = buildStripCards({ now: day(2026, 12, 17), reminders: [] });
  assert.deepEqual(cards.map((c) => c.kind), ["ayah", "birthday", "occasion"]);
  assert.equal(cards[1].person.name, "Zainab");
  assert.equal(cards[1].person.daysAway, 2);
});

test("today's reminders: open, daily, today's weekday, one-offs due today", () => {
  const now = day(2026, 12, 17, 9); // a Thursday
  const items = [
    { id: 1, text: "Pay the school fee", done: false },
    { id: 2, text: "Vitamins", time: "08:00", repeat: "daily", done: false },
    { id: 3, text: "Bins out", time: "21:00", repeat: "thu", done: false },
    { id: 4, text: "Swimming", time: "16:00", repeat: "sun", done: false },
    { id: 5, text: "Dentist", time: "15:00", repeat: "once", due: day(2026, 12, 17, 15).getTime(), done: false },
    { id: 6, text: "Old one-off", time: "15:00", repeat: "once", due: day(2026, 12, 16, 15).getTime(), done: false },
    { id: 7, text: "Done already", time: "08:00", repeat: "daily", done: true },
  ];
  assert.deepEqual(remindersForToday(items, now).map((r) => r.id), [2, 5, 3, 1]);
});

test("broken reminder storage never breaks the strip", () => {
  const now = day(2026, 12, 17);
  assert.deepEqual(remindersForToday(null, now), []);
  assert.deepEqual(remindersForToday("nonsense", now), []);
  assert.deepEqual(remindersForToday([null, {}, { text: "  " }, { text: 5 }], now), []);
  const cards = buildStripCards({ now, reminders: [null, { text: "Milk" }] });
  assert.equal(cards.find((c) => c.kind === "reminders").items.length, 1);
});

test("a family birthday holds the strip all day", () => {
  const cards = buildStripCards({ now: day(2026, 12, 19) });
  assert.equal(cards[pinnedIndex(cards)].kind, "birthday");
  assert.equal(pinnedIndex(buildStripCards({ now: day(2026, 12, 18) })), -1);
});

test("Eid holds the strip the day before and on the day", () => {
  // Find Eid al-Fitr 1448 from the same calendar the app uses.
  const from = day(2027, 1, 1);
  const eid = nextHijriEvents(from, 10).find((e) => e.name === "Eid al-Fitr");
  const eidDay = new Date(from);
  eidDay.setDate(from.getDate() + eid.daysAway);
  const shift = (n) => {
    const d = new Date(eidDay);
    d.setDate(eidDay.getDate() + n);
    return d;
  };
  const kindPinned = (d) => {
    const cards = buildStripCards({ now: d });
    const i = pinnedIndex(cards);
    return i === -1 ? null : cards[i].kind;
  };
  assert.equal(kindPinned(shift(-2)), null);
  assert.equal(kindPinned(shift(-1)), "occasion");
  assert.equal(kindPinned(shift(0)), "occasion");
});

test("a birthday beats Eid when both fall on the same day", () => {
  const cards = [
    { kind: "occasion", occasion: { name: "Eid al-Adha", daysAway: 0 } },
    { kind: "birthday", person: { name: "X", daysAway: 0 } },
  ];
  assert.equal(pinnedIndex(cards), 1);
});

test("a card marked pin holds the strip before anything else", () => {
  const cards = [
    { kind: "birthday", person: { name: "X", daysAway: 0 } },
    { kind: "qadr", pin: true },
  ];
  assert.equal(pinnedIndex(cards), 1);
});
