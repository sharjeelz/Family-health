// Today's prayer times on the server (Umm al-Qura, Riyadh — the same fallback
// location the tablet uses). For the parts that run without a screen: the
// night gate alert and the Ramadan alerts. SERVER ONLY.
//
// Fetched once a day. A failure is retried after an hour; until then callers
// get nulls and use their own fallbacks.
const g = globalThis;
g.__prayerServer ||= null;

export async function todaysTimes() {
  const key = new Date().toDateString();
  const p = g.__prayerServer;
  if (p && p.key === key && (p.fajr || Date.now() - p.failedAt < 3600000)) return p;
  try {
    const res = await fetch("https://api.aladhan.com/v1/timings?latitude=24.7136&longitude=46.6753&method=4", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const t = (await res.json()).data.timings;
    // Aladhan sometimes appends a zone, "05:07 (+03)"; keep HH:MM.
    const hm = (s) => String(s || "").slice(0, 5) || null;
    g.__prayerServer = { key, fajr: hm(t.Fajr), maghrib: hm(t.Maghrib), isha: hm(t.Isha) };
  } catch {
    g.__prayerServer = { key, fajr: null, maghrib: null, isha: null, failedAt: Date.now() };
  }
  return g.__prayerServer;
}
