import { reminders } from "../../../lib/lists";
import { rejectCrossSite } from "../../../lib/sameOrigin";

// The shared reminders. Telegram's /remind adds to them, so never cache.
export const dynamic = "force-dynamic";

const fail = (err, status = 503) => Response.json({ ok: false, error: err.code || err.message }, { status });
const ok = async (extra = {}) => Response.json({ ok: true, items: await reminders.list(), ...extra });

export async function GET() {
  try {
    return await ok();
  } catch (err) {
    return fail(err);
  }
}

// A reminder's fields add one; { import: [...] } brings the tablet's old list in once.
export async function POST(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const body = await request.json();
    if (Array.isArray(body.import)) return await ok({ imported: await reminders.importAll(body.import) });
    const added = await reminders.add(body);
    return await ok({ added });
  } catch (err) {
    return fail(err, /needs some text/.test(err.message) ? 400 : 503);
  }
}

// { id, done } ticks it; { id, ...fields } edits it.
export async function PATCH(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const body = await request.json();
    const id = Number(body.id);
    if (Object.keys(body).length === 2 && "done" in body) await reminders.setDone(id, Boolean(body.done));
    else await reminders.update(id, body);
    return await ok();
  } catch (err) {
    return fail(err, /needs some text/.test(err.message) ? 400 : 503);
  }
}

// ?id=123
export async function DELETE(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    await reminders.remove(Number(new URL(request.url).searchParams.get("id")));
    return await ok();
  } catch (err) {
    return fail(err);
  }
}
