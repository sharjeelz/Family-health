// Guards the routes that change shared data (the grocery list, reminders).
//
// They have no login, like the rest of this LAN-only dashboard, so the risk is
// another website open on a phone on the home wifi quietly posting to them.
// Browsers already stop other sites sending PATCH, DELETE or JSON requests
// cross-origin; what still gets through is a "simple" POST with a text body.
// So a change must be a JSON request, and when the browser says which site it
// came from, that must be this one.
export function rejectCrossSite(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let host = null;
    try {
      host = new URL(origin).host;
    } catch {}
    if (host !== request.headers.get("host")) {
      return Response.json({ ok: false, error: "Not from this dashboard" }, { status: 403 });
    }
  }
  const method = request.method.toUpperCase();
  if ((method === "POST" || method === "PATCH") && !/^application\/json\b/i.test(request.headers.get("content-type") || "")) {
    return Response.json({ ok: false, error: "Expected JSON" }, { status: 415 });
  }
  return null;
}
