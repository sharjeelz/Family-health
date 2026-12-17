import { grocery } from "../../../lib/lists";
import { rejectCrossSite } from "../../../lib/sameOrigin";

// The shared grocery list. Telegram's /buy and /got change it too, so never cache.
export const dynamic = "force-dynamic";

const fail = (err) => Response.json({ ok: false, error: err.code || err.message }, { status: 503 });
const ok = async (extra = {}) => Response.json({ ok: true, items: await grocery.list(), ...extra });

export async function GET() {
  try {
    return await ok();
  } catch (err) {
    return fail(err);
  }
}

// { text } adds one item, { import: [...] } brings the tablet's old list in once.
export async function POST(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const body = await request.json();
    if (Array.isArray(body.import)) return await ok({ imported: await grocery.importAll(body.import) });
    const { added, skipped } = await grocery.add(body.text, { id: body.id });
    return await ok({ added, skipped });
  } catch (err) {
    return fail(err);
  }
}

// { id, done }
export async function PATCH(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const { id, done } = await request.json();
    await grocery.setDone(Number(id), Boolean(done));
    return await ok();
  } catch (err) {
    return fail(err);
  }
}

// ?id=123 deletes one item; ?done=1 clears everything bought.
export async function DELETE(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  try {
    const q = new URL(request.url).searchParams;
    if (q.get("done") === "1") await grocery.clearDone();
    else await grocery.remove(Number(q.get("id")));
    return await ok();
  } catch (err) {
    return fail(err);
  }
}
