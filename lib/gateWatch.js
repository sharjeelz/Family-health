// Night gate alert: listens to the recorder's event stream and, when a person
// is seen on the front camera between Isha and Fajr, sends a photo to the
// family group and puts it on the fridge. SERVER ONLY.
//
// Off unless GATE_ENABLED=1. GATE_CAMERA picks the camera (default 3, Front
// Street). The rules themselves are in lib/gateEvents.js.
import { alertStream, snapshot, isEnabled as nvrEnabled } from "./nvr";
import { sendPhoto, isConfigured as telegramConfigured } from "./telegram";
import { takeAlerts, shouldAlert } from "./gateEvents";

// On globalThis so a dev recompile does not open a second stream beside the
// first, nor forget when the last alert went out.
const g = globalThis;
g.__gateWatch ||= { started: false, status: "off", lastAlertAt: 0, latest: null, prayer: null };
const S = g.__gateWatch;

const CAMERA = () => Number(process.env.GATE_CAMERA || 3);
const STALL_MS = 60 * 1000; // the recorder sends a heartbeat every ~10 s; silence this long means a dead line
const SHOW_MS = 60 * 1000; // how long the fridge shows an alert

export const gateEnabled = () => process.env.GATE_ENABLED === "1" && nvrEnabled();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Today's Isha and Fajr, Umm al-Qura, for Riyadh (the same fallback the
// tablet uses). Fetched once a day; a failure is retried after an hour, and
// until then lib/gateEvents.js falls back to 19:00–05:00.
async function nightTimes() {
  const key = new Date().toDateString();
  const p = S.prayer;
  if (p && p.key === key && (p.isha || Date.now() - p.failedAt < 3600000)) return p;
  try {
    const res = await fetch("https://api.aladhan.com/v1/timings?latitude=24.7136&longitude=46.6753&method=4", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const t = (await res.json()).data.timings;
    S.prayer = { key, isha: t.Isha, fajr: t.Fajr };
  } catch {
    S.prayer = { key, isha: null, fajr: null, failedAt: Date.now() };
  }
  return S.prayer;
}

function clock(d) {
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// Takes the photo, keeps it for the fridge, and sends it to the family group.
async function fire({ test = false } = {}) {
  const at = new Date();
  let photo = null;
  try {
    photo = await snapshot(CAMERA(), { full: true });
  } catch (err) {
    console.log("[gate] snapshot failed:", err.message);
  }
  S.latest = { id: at.getTime(), at: at.getTime(), photo, test };
  const caption = test
    ? `Test: the front camera alert works — ${clock(at)}`
    : `Someone at the front — ${clock(at)}`;
  if (telegramConfigured() && photo) {
    try {
      await sendPhoto(photo, caption);
    } catch (err) {
      console.log("[gate] Telegram failed:", err.message);
    }
  }
}

async function consider(alert) {
  const { isha, fajr } = await nightTimes();
  const ok = shouldAlert({ alert, camera: CAMERA(), now: new Date(), lastAlertAt: S.lastAlertAt, isha, fajr });
  if (!ok) return;
  S.lastAlertAt = Date.now();
  await fire();
}

// One connection, kept open; reconnects after 5 s, doubling to 5 minutes.
async function run() {
  let backoff = 5000;
  for (;;) {
    const ac = new AbortController();
    let stall = null;
    const feed = () => {
      clearTimeout(stall);
      stall = setTimeout(() => ac.abort(new Error("no heartbeat from the recorder")), STALL_MS);
    };
    try {
      feed();
      const res = await alertStream(ac.signal);
      S.status = "listening";
      backoff = 5000;
      const decoder = new TextDecoder();
      let buffer = "";
      for await (const chunk of res.body) {
        feed();
        buffer += decoder.decode(chunk, { stream: true });
        const { alerts, rest } = takeAlerts(buffer);
        buffer = rest;
        for (const a of alerts) await consider(a);
      }
      S.status = "reconnecting: the recorder closed the stream";
    } catch (err) {
      S.status = `reconnecting: ${ac.signal.reason?.message || err.message}`;
    } finally {
      clearTimeout(stall);
    }
    console.log(`[gate] ${S.status}; retrying in ${backoff / 1000}s`);
    await sleep(backoff);
    backoff = Math.min(backoff * 2, 5 * 60 * 1000);
  }
}

// Starts the listener once per server. Called from /api/gate, which the
// tablet polls; `next dev` has no other start-up hook.
export function ensureWatching() {
  if (!gateEnabled() || S.started) return;
  S.started = true;
  S.status = "connecting";
  run();
}

// Sends one alert now, whatever the time and however recent the last one.
export async function testAlert() {
  S.lastAlertAt = Date.now();
  await fire({ test: true });
  return S.latest;
}

export function gateState() {
  const recent = S.latest && Date.now() - S.latest.at < SHOW_MS ? S.latest : null;
  return {
    enabled: gateEnabled(),
    status: S.status,
    alert: recent ? { id: recent.id, at: recent.at, test: recent.test, hasPhoto: Boolean(recent.photo) } : null,
  };
}

export function latestPhoto() {
  return S.latest?.photo || null;
}
