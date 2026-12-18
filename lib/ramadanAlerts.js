// Telegram reminders in Ramadan: 30 minutes before Sehri ends and 15 before
// Iftar, once a day each. SERVER ONLY. Started by the tablet's first poll of
// /api/ramadan, then runs on its own every 30 seconds, so it carries on if
// the tablet is switched off. The timing rules are in lib/ramadan.js.
import { sendMessage, isConfigured } from "./telegram";
import { todaysTimes } from "./prayerServer";
import { ramadanInfo, alertsDue, clock12 } from "./ramadan";

const g = globalThis;
g.__ramadanAlerts ||= { started: false, sent: new Set() };
const S = g.__ramadanAlerts;

export const ramadanShift = () => Math.max(-1, Math.min(1, Number(process.env.RAMADAN_SHIFT || 0) || 0));

async function tick() {
  const times = await todaysTimes();
  if (!times.fajr || !times.maghrib) return;
  const now = new Date();
  const info = ramadanInfo(now, { maghrib: times.maghrib, shift: ramadanShift() });
  for (const a of alertsDue(now, times, info)) {
    if (S.sent.has(a.key)) continue;
    S.sent.add(a.key);
    const text =
      a.kind === "sehri"
        ? `🌙 Sehri ends in 30 minutes — ${clock12(a.at)}`
        : `🌅 Iftar in 15 minutes — ${clock12(a.at)}`;
    if (isConfigured()) {
      await sendMessage(text).catch((err) => console.log("[ramadan] Telegram failed:", err.message));
    }
  }
  // Keep the memory of sent alerts to the last few days.
  if (S.sent.size > 20) S.sent = new Set([...S.sent].slice(-10));
}

export function ensureRamadanAlerts() {
  if (S.started) return;
  S.started = true;
  const loop = () =>
    tick()
      .catch((err) => console.log("[ramadan] tick failed:", err.message))
      .finally(() => setTimeout(loop, 30000));
  loop();
}
