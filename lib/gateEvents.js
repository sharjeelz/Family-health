// Deciding whether something the recorder reports should become a gate alert.
// Pure functions, no I/O (tests/gateEvents.test.mjs); lib/gateWatch.js does
// the listening and the sending.

export const COOLDOWN_MS = 2 * 60 * 1000;
export const ALERT_TYPES = new Set(["vmd", "fielddetection", "linedetection"]);

const tag = (xml, name) => {
  const m = new RegExp(`<${name}>([^<]*)</${name}>`, "i").exec(xml);
  return m ? m[1].trim() : null;
};

// The alert stream is multipart: each part carries one <EventNotificationAlert>
// document. Pulls out every complete one in `buffer` and returns them parsed,
// with whatever is left over (a part still arriving) in `rest`.
export function takeAlerts(buffer) {
  const alerts = [];
  const re = /<EventNotificationAlert[\s\S]*?<\/EventNotificationAlert>/gi;
  let end = 0;
  for (let m; (m = re.exec(buffer)); ) {
    const xml = m[0];
    // AcuSense recorders name the target in either tag, sometimes once per
    // detection region; any "human" counts.
    const targets = [...xml.matchAll(/<(?:targetType|detectionTarget)>([^<]*)</gi)].flatMap((t) => t[1].toLowerCase().split(",").map((x) => x.trim()).filter(Boolean));
    alerts.push({
      channel: Number(tag(xml, "channelID") || tag(xml, "dynChannelID") || 0),
      type: (tag(xml, "eventType") || "").toLowerCase(),
      state: (tag(xml, "eventState") || "").toLowerCase(),
      targets,
      time: tag(xml, "dateTime"),
    });
    end = re.lastIndex;
  }
  // Keep at most the tail after the last complete document; a runaway buffer
  // with no closing tag is dropped rather than growing for ever.
  const rest = buffer.slice(end);
  return { alerts, rest: rest.length > 200000 ? "" : rest };
}

// "HH:MM" → minutes after midnight.
const mins = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

// Night is Isha to the next Fajr. Without prayer times: 19:00 to 05:00.
export function isNight(now, isha, fajr) {
  let start = mins(isha);
  let end = mins(fajr);
  if (start === null || end === null) {
    start = 19 * 60;
    end = 5 * 60;
  }
  const t = now.getHours() * 60 + now.getMinutes();
  return start > end ? t >= start || t < end : t >= start && t < end;
}

// Is this a person at the gate camera that should alert now?
export function isGateEvent(alert, camera) {
  if (alert.channel !== camera) return false;
  if (!ALERT_TYPES.has(alert.type) || alert.state !== "active") return false;
  // Where the recorder says what it saw, only a person counts; a passing car
  // on the street does not. Older events with no target type still count.
  return alert.targets.length === 0 || alert.targets.includes("human");
}

export function shouldAlert({ alert, camera, now, lastAlertAt, isha, fajr, force = false }) {
  if (!isGateEvent(alert, camera)) return false;
  if (force) return true;
  if (!isNight(now, isha, fajr)) return false;
  return !lastAlertAt || now.getTime() - lastAlertAt >= COOLDOWN_MS;
}
