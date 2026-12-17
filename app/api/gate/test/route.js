import { gateEnabled, testAlert } from "../../../../lib/gateWatch";
import { rejectCrossSite } from "../../../../lib/sameOrigin";

// Sends one gate alert now, ignoring the night window and the cool-down, to
// check the photo reaches the family group and the fridge.
export const dynamic = "force-dynamic";

export async function POST(request) {
  const refused = rejectCrossSite(request);
  if (refused) return refused;
  if (!gateEnabled()) {
    return Response.json({ ok: false, error: "Set GATE_ENABLED=1 in .env.local" }, { status: 409 });
  }
  const alert = await testAlert();
  return Response.json({ ok: true, hasPhoto: Boolean(alert.photo) });
}
