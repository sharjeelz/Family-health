// Day or night for the fridge display. Night runs from sunset to sunrise, using
// the times the weather feed already returns. Without them (no internet, first
// boot) it falls back to 06:00 and 18:00.
//
// Night stays off until every section has been converted to the colour tokens,
// so a half-converted app is never shown in the dark. `?theme=night` forces it
// anyway, for previews and screenshots.
export const NIGHT_ENABLED = false;

const FALLBACK_SUNRISE = "06:00";
const FALLBACK_SUNSET = "18:00";

function minutesOf(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || "");
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

export function themeAt(now, sunrise, sunset) {
  let rise = minutesOf(sunrise);
  let set = minutesOf(sunset);
  if (rise === null || set === null || rise >= set) {
    rise = minutesOf(FALLBACK_SUNRISE);
    set = minutesOf(FALLBACK_SUNSET);
  }
  const t = now.getHours() * 60 + now.getMinutes();
  return t >= rise && t < set ? "day" : "night";
}

export function forcedTheme(search) {
  const v = new URLSearchParams(search || "").get("theme");
  return v === "day" || v === "night" ? v : null;
}

export function resolveTheme({ now, sunrise, sunset, search, nightEnabled = NIGHT_ENABLED }) {
  const forced = forcedTheme(search);
  if (forced) return forced;
  if (!nightEnabled) return "day";
  return themeAt(now, sunrise, sunset);
}
