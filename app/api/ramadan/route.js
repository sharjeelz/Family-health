import { load, setFast, addJuz } from "../../../lib/ramadanStore";
import { ensureRamadanAlerts, ramadanShift } from "../../../lib/ramadanAlerts";
import { rejectCrossSite } from "../../../lib/sameOrigin";

// Ramadan: the moon-sighting shift, and this year's fasts and juz counts.
// Polling this is also what starts the Sehri/Iftar Telegram reminders.
export const dynamic = "force-dynamic";

const fail = (err) => {
  const bad = /^(Bad|Unknown)/.test(err.message);
  return Response.json({ ok: false, error: err.code || err.message }, { status: bad ? 400 : 503 });
};

export async function GET(request) {
  ensureRamadanAlerts();
  const year = Number(new URL(request.url).searchParams.get("year"));
  const base = { ok: true, shift: ramadanShift() };
  if (!year) return Response.json(base);
  try {
    return Response.json({ ...base, ...(await load(year)) });
  } catch (err) {
    return fail(err);
  }
}

// { kind: "fast", year, day, person, status } — status null clears it
// { kind: "juz", year, person, delta: 1 | -1 }
export async function POST(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const b = await request.json();
    const year = Number(b.year);
    if (b.kind === "fast") await setFast(year, Number(b.day), String(b.person), b.status ?? null);
    else if (b.kind === "juz") await addJuz(year, String(b.person), b.delta);
    else throw new Error("Bad request");
    return Response.json({ ok: true, shift: ramadanShift(), ...(await load(year)) });
  } catch (err) {
    return fail(err);
  }
}
