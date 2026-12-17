"use client";

import { useEffect, useState } from "react";
import ScrollPanel from "./ScrollPanel";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Rows come back as "YYYY-MM-DD" strings (dateStrings in lib/db.js), so format
// them by hand rather than through Date — no timezone shifting on the tablet.
function fmt(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${MON[Number(m) - 1]} ${Number(d)}, ${y}`;
}

const CAT = {
  exam: "text-accent bg-accent/15",
  holiday: "text-accent bg-accent/15",
  ptm: "text-good bg-good/15",
  term: "text-good bg-good/15",
  event: "text-muted bg-raised",
};

// School → Events, right: the whole year, live from the family database.
export default function SchoolCalendarTable({ limit = 50 }) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    let alive = true;
    fetch(`/api/school-calendar?limit=${limit}`)
      .then((r) => r.json())
      .then((d) => alive && setState(d.ok ? { status: "ready", events: d.events } : { status: "error", error: d.error }))
      .catch((e) => alive && setState({ status: "error", error: e.message }));
    return () => {
      alive = false;
    };
  }, [limit]);

  return (
    <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-title text-3xl text-fg">The whole year</h2>
        {state.status === "ready" && <span className="text-base text-muted">{state.events.length} events</span>}
      </div>
      <p className="text-base text-muted mb-4">Live from the family database.</p>

      {state.status === "loading" && <p className="text-xl text-muted py-6">Loading…</p>}

      {state.status === "error" && (
        <div className="rounded-2xl border border-dashed border-line bg-raised p-6">
          <p className="text-xl font-700 text-fg">Database unreachable</p>
          <p className="text-base text-muted mt-1">{state.error}</p>
        </div>
      )}

      {state.status === "ready" && (
        <ScrollPanel className="flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-base uppercase tracking-wide text-muted">
                <th className="py-2 pr-4 font-600">Event</th>
                <th className="py-2 pr-4 font-600 whitespace-nowrap">Starts</th>
                <th className="py-2 pr-4 font-600 whitespace-nowrap">Ends</th>
                <th className="py-2 font-600">Type</th>
              </tr>
            </thead>
            <tbody>
              {state.events.map((e) => (
                <tr key={e.id} className="border-t border-line align-top">
                  <td className="py-3 pr-4 text-lg font-600 text-fg leading-snug">{e.title}</td>
                  <td className="py-3 pr-4 text-base text-muted whitespace-nowrap">{fmt(e.start_date)}</td>
                  <td className="py-3 pr-4 text-base text-muted whitespace-nowrap">
                    {e.end_date ? fmt(e.end_date) : "—"}
                  </td>
                  <td className="py-3">
                    <span className={`text-base font-600 px-3 py-1 rounded-full ${CAT[e.category] || CAT.event}`}>
                      {e.category}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollPanel>
      )}
    </section>
  );
}
