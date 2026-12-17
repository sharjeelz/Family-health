// Guards the routes that change shared data (the grocery list, reminders).
//
// They have no login, like the rest of this LAN-only dashboard, so the risk is
// another website open on a phone on the home wifi quietly posting to them.
// Browsers already stop other sites sending PATCH, DELETE or JSON requests
// cross-origin; what still gets through is a "simple" POST with a text body.
// So a change must be a JSON request, and when the browser says which site it
// came from, that must be this one.
//
// The dashboard is only ever reached by IP address (the tablet) or localhost.
// Refusing any other Host name also stops DNS rebinding, where a hostile
// domain is pointed at this laptop so its requests look same-site. (HTTPS
// already blocks that, since the certificate only names the IPs, but this
// check does not depend on it.)
function hostIsAddress(hostHeader) {
  const name = String(hostHeader || "").replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
  return name === "localhost" || /^\d{1,3}(\.\d{1,3}){3}$/.test(name) || /^[0-9a-f:]+$/i.test(name);
}

export function rejectCrossSite(request) {
  if (!hostIsAddress(request.headers.get("host"))) {
    return Response.json({ ok: false, error: "Use the dashboard's address" }, { status: 403 });
  }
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
