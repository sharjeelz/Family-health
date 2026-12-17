import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTime, parseReminder, parseCommand, matchItems, describeReminder, splitCommand } from "../lib/listCommands.js";

// Thursday 17 December 2026, 10:00 in the morning.
const NOW = new Date(2026, 11, 17, 10, 0);
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();

test("times", () => {
  assert.equal(parseTime("4pm"), "16:00");
  assert.equal(parseTime("4:30pm"), "16:30");
  assert.equal(parseTime("4.30 pm"), "16:30");
  assert.equal(parseTime("16:30"), "16:30");
  assert.equal(parseTime("12am"), "00:00");
  assert.equal(parseTime("12pm"), "12:00");
  assert.equal(parseTime("9AM"), "09:00");
  for (const bad of ["4", "13pm", "0am", "25:00", "4:75pm", "four", ""]) assert.equal(parseTime(bad), null, bad);
});

test("remind: tomorrow and today", () => {
  assert.deepEqual(parseReminder("Dentist tomorrow 4pm", NOW), { text: "Dentist", time: "16:00", repeat: "once", due: at(18, 16) });
  assert.deepEqual(parseReminder("Call Ammi today 6:30pm", NOW), { text: "Call Ammi", time: "18:30", repeat: "once", due: at(17, 18, 30) });
  assert.match(parseReminder("Call today 9am", NOW).error, /already passed/);
});

test("remind: weekdays and daily repeat", () => {
  assert.deepEqual(parseReminder("Bins Thu 9pm", NOW), { text: "Bins", time: "21:00", repeat: "thu", due: null });
  assert.deepEqual(parseReminder("Swimming saturday 4 pm", NOW), { text: "Swimming", time: "16:00", repeat: "sat", due: null });
  assert.deepEqual(parseReminder("Vitamins daily 8am", NOW), { text: "Vitamins", time: "08:00", repeat: "daily", due: null });
  assert.deepEqual(parseReminder("Vitamins every day 8am", NOW), { text: "Vitamins", time: "08:00", repeat: "daily", due: null });
});

test("remind: time only is the next time it comes round", () => {
  assert.equal(parseReminder("Tea 11am", NOW).due, at(17, 11));
  assert.equal(parseReminder("Tea 9am", NOW).due, at(18, 9));
});

test("remind: no time is an open to-do; a day without a time is refused", () => {
  assert.deepEqual(parseReminder("Pay the school fee", NOW), { text: "Pay the school fee", time: null, repeat: null, due: null });
  assert.deepEqual(parseReminder("Buy 4 tyres", NOW), { text: "Buy 4 tyres", time: null, repeat: null, due: null });
  assert.match(parseReminder("Dentist tomorrow", NOW).error, /what time/i);
  assert.match(parseReminder("4pm", NOW).error, /say/);
  assert.match(parseReminder("", NOW).error, /say/);
});

test("commands, including the @botname form groups send", () => {
  assert.deepEqual(splitCommand("/buy@FamilyFridgeBot milk"), { cmd: "buy", rest: "milk" });
  assert.deepEqual(parseCommand("/buy milk, eggs,  atta", NOW), { cmd: "buy", items: ["milk", "eggs", "atta"] });
  assert.deepEqual(parseCommand("/buy milk\neggs", NOW), { cmd: "buy", items: ["milk", "eggs"] });
  assert.ok(parseCommand("/buy", NOW).error);
  assert.deepEqual(parseCommand("/LIST", NOW), { cmd: "list" });
  assert.deepEqual(parseCommand("/got milk", NOW), { cmd: "got", query: "milk" });
  assert.equal(parseCommand("/remind Bins Thu 9pm", NOW).reminder.repeat, "thu");
  assert.equal(parseCommand("/meeting", NOW), null);
  assert.equal(parseCommand("buy milk", NOW), null);
});

test("/got matching: exact wins, otherwise every item containing the words", () => {
  const items = [
    { id: 1, text: "Milk", done: false },
    { id: 2, text: "Milk powder", done: false },
    { id: 3, text: "Eggs", done: true },
  ];
  assert.deepEqual(matchItems(items, "milk").map((i) => i.id), [1]);
  assert.deepEqual(matchItems(items, "mil").map((i) => i.id), [1, 2]);
  assert.deepEqual(matchItems(items, "eggs"), []); // already bought
});

test("reading a reminder back", () => {
  assert.equal(describeReminder({ time: "16:00", repeat: "once", due: at(18, 16) }), "Fri 18 Dec, 4:00 PM");
  assert.equal(describeReminder({ time: "21:00", repeat: "thu" }), "every Thursday, 9:00 PM");
  assert.equal(describeReminder({ time: "08:00", repeat: "daily" }), "every day, 8:00 AM");
  assert.equal(describeReminder({ time: null }), "no time");
});
