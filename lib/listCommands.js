// Reading the family group's list commands: /buy, /list, /got and /remind.
// Pure functions, no I/O, so the fiddly parts are tested on their own
// (tests/listCommands.test.mjs). lib/commands.js acts on the result.

const WEEKDAYS = {
  sun: "sun", sunday: "sun",
  mon: "mon", monday: "mon",
  tue: "tue", tues: "tue", tuesday: "tue",
  wed: "wed", weds: "wed", wednesday: "wed",
  thu: "thu", thur: "thu", thurs: "thu", thursday: "thu",
  fri: "fri", friday: "fri",
  sat: "sat", saturday: "sat",
};
const WHEN_WORDS = { today: "today", tomorrow: "tomorrow", tmrw: "tomorrow", daily: "daily", everyday: "daily" };

export const REMIND_HELP =
  "Write it like:\n/remind Dentist tomorrow 4pm\n/remind Bins Thu 9pm (every Thursday)\n/remind Vitamins daily 8am\n/remind Pay the school fee (no time)";

// "4pm", "4:30pm", "4.30 pm", "16:30" → "HH:MM", or null. A bare "4" is not a
// time: it is just as likely part of the text ("Buy 4 tyres").
export function parseTime(s) {
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?$/i.exec(String(s).trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3] && m[3].toLowerCase();
  if (!ap && !m[2]) return null;
  if (min > 59) return null;
  if (ap) {
    if (h < 1 || h > 12) return null;
    if (ap === "pm" && h !== 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
  } else if (h > 23) {
    return null;
  }
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function atTime(day, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

// The words after /remind → a reminder (same shape as the tablet makes), or
// { error }. WHEN and TIME are read from the end; everything before is text.
export function parseReminder(rest, now = new Date()) {
  const words = String(rest || "").trim().split(/\s+/).filter(Boolean);

  // TIME: the last word, or the last two when the second is am/pm ("4 pm").
  let time = null;
  if (words.length >= 2 && /^(am|pm)$/i.test(words[words.length - 1])) {
    time = parseTime(words.slice(-2).join(""));
    if (time) words.splice(-2);
  }
  if (!time && words.length) {
    time = parseTime(words[words.length - 1]);
    if (time) words.pop();
  }

  // WHEN: the word before the time ("every day" counts as one).
  let when = null;
  if (words.length >= 2 && /^every$/i.test(words[words.length - 2]) && /^day$/i.test(words[words.length - 1])) {
    when = "daily";
    words.splice(-2);
  } else if (words.length) {
    const w = words[words.length - 1].toLowerCase();
    if (WHEN_WORDS[w] || WEEKDAYS[w]) {
      when = WHEN_WORDS[w] || WEEKDAYS[w];
      words.pop();
    }
  }

  const text = words.join(" ").trim();
  if (!text) return { error: `What should the reminder say?\n${REMIND_HELP}` };
  if (when && !time) return { error: `At what time? ${REMIND_HELP}` };
  if (!time) return { text, time: null, repeat: null, due: null };

  if (when === "daily" || (when && when.length === 3)) return { text, time, repeat: when, due: null };

  // A one-off: today, tomorrow, or (no WHEN) the next time that clock comes round.
  let at = atTime(now, time);
  if (when === "tomorrow") at = new Date(at.getTime() + 86400000);
  else if (when === "today") {
    if (at <= now) return { error: `${fmtTime(time)} today has already passed.` };
  } else if (at <= now) {
    at = new Date(at.getTime() + 86400000);
  }
  return { text, time, repeat: "once", due: at.getTime() };
}

// "/buy@FridgeBot milk" → { cmd: "buy", rest: "milk" }, or null.
export function splitCommand(text) {
  const m = /^\/([a-z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i.exec(String(text || "").trim());
  if (!m) return null;
  return { cmd: m[1].toLowerCase(), rest: (m[2] || "").trim() };
}

// A message → what to do, or null if it is not a list command.
export function parseCommand(text, now = new Date()) {
  const c = splitCommand(text);
  if (!c) return null;
  if (c.cmd === "buy") {
    const items = c.rest.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    return items.length ? { cmd: "buy", items } : { cmd: "buy", error: "What should I add? e.g. /buy milk, eggs, atta" };
  }
  if (c.cmd === "list") return { cmd: "list" };
  if (c.cmd === "got") {
    return c.rest ? { cmd: "got", query: c.rest } : { cmd: "got", error: "Which one? e.g. /got milk" };
  }
  if (c.cmd === "remind") {
    const r = parseReminder(c.rest, now);
    return r.error ? { cmd: "remind", error: r.error } : { cmd: "remind", reminder: r };
  }
  return null;
}

// Items still to buy that match the words of a /got: an exact match wins;
// otherwise every item containing them.
export function matchItems(items, query) {
  const q = String(query).trim().toLowerCase();
  const open = items.filter((i) => !i.done);
  const exact = open.filter((i) => i.text.toLowerCase() === q);
  if (exact.length) return exact.slice(0, 1);
  return open.filter((i) => i.text.toLowerCase().includes(q));
}

const DAY_NAMES = { sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday" };
const SHORT_DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// How the bot reads a reminder back: "Fri 18 Dec, 4:00 PM", "every Thursday, 9:00 PM".
export function describeReminder(r) {
  if (!r.time) return "no time";
  if (r.repeat === "daily") return `every day, ${fmtTime(r.time)}`;
  if (DAY_NAMES[r.repeat]) return `every ${DAY_NAMES[r.repeat]}, ${fmtTime(r.time)}`;
  const d = new Date(r.due);
  return `${SHORT_DAY[d.getDay()]} ${d.getDate()} ${SHORT_MON[d.getMonth()]}, ${fmtTime(r.time)}`;
}
