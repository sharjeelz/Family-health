import { ensureWatching, gateState } from "../../../lib/gateWatch";

// Polled by the tablet's GateAlert banner. Also what starts the listener: the
// first poll after the server comes up opens the recorder's event stream.
export const dynamic = "force-dynamic";

export async function GET() {
  ensureWatching();
  return Response.json(gateState());
}
