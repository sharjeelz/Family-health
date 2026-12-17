"use client";

import { useState, useEffect } from "react";
import { CHILDREN } from "../lib/plan";
import ScrollPanel from "./ScrollPanel";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function when(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
}

// School → Memories: photographs from school events, sent to the family group
// and filed here. Tap one to see it full screen.
export default function Memories() {
  const [state, setState] = useState({ status: "loading" });
  const [who, setWho] = useState("all");
  const [open, setOpen] = useState(null); // a photo shown full screen

  // A photograph sent from the event should appear without anyone reloading
  // the fridge. Only while this tab is open — the component is unmounted the
  // rest of the time, so nothing polls in the background all day.
  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const d = await (await fetch("/api/memories")).json();
        if (!alive) return;
        if (d.ok) setState({ status: "ready", memories: d.memories });
        else setState({ status: "error", error: d.error });
      } catch (e) {
        // Keep whatever is already on screen rather than blanking it for one
        // missed poll; only a first failure has nothing to fall back on.
        if (alive) setState((s) => (s.status === "ready" ? s : { status: "error", error: e.message }));
      }
    };

    load();
    const iv = setInterval(load, 20000);

    // Coming back to the tablet after sending a photo should not mean waiting
    // out the interval.
    const onVisible = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const all = state.memories || [];
  // A photo with no child named belongs to both, so it shows under either.
  const shown = who === "all" ? all : all.filter((m) => !m.child_id || m.child_id === who);

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center gap-6">
        <div className="flex gap-1.5 rounded-2xl bg-raised p-1.5">
          {/* "All", not "Both": this shows everything, including photographs of
              one child. Labelled "Both" it read as "photographs of both of
              them", which made a picture of Zohaib look wrongly filed. */}
          {[["all", "All"], ...CHILDREN.map((c) => [c.id, c.name])].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setWho(id)}
              aria-pressed={who === id}
              className={`min-w-[140px] h-16 px-6 rounded-xl text-xl font-600 transition active:scale-[0.97] ${
                who === id ? "bg-inverse text-on-inverse" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-base text-muted">Send a photo to the family group with a caption — it lands here.</p>
      </div>

      {state.status === "loading" && <p className="text-xl text-muted py-6">Loading…</p>}

      {state.status === "error" && (
        <div className="rounded-2xl border border-dashed border-line bg-raised p-6">
          <p className="text-xl font-700 text-fg">Can&apos;t reach the memories</p>
          <p className="text-base text-muted mt-1">{state.error}</p>
        </div>
      )}

      {state.status === "ready" && shown.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line bg-raised p-8">
          <p className="text-xl font-700 text-fg">Nothing here yet</p>
          <p className="text-xl text-muted mt-1">
            Send a photo to the family group with a caption like <span className="font-700">“Zohaib sports day”</span>
          </p>
        </div>
      )}

      {state.status === "ready" && shown.length > 0 && (
        <ScrollPanel className="flex-1">
          <ul className="grid grid-cols-4 gap-4">
            {shown.map((m) => (
              <li key={m.id}>
                <button
                  onClick={() => setOpen(m)}
                  className="w-full text-left rounded-2xl overflow-hidden bg-surface border border-line shadow-tile active:scale-[0.98] transition"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/memories/${m.id}`} alt={m.title} loading="lazy" className="w-full h-40 object-cover" />
                  <div className="px-4 py-3">
                    <p className="text-lg font-600 text-fg truncate">{m.title}</p>
                    <p className="text-base text-muted">{when(m.taken_at)}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </ScrollPanel>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 bg-bg/95 flex flex-col items-center justify-center p-6 cursor-pointer"
          onClick={() => setOpen(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/memories/${open.id}`}
            alt={open.title}
            className="max-w-full max-h-[78vh] rounded-3xl object-contain shadow-tile"
          />
          <p className="text-2xl font-700 text-fg mt-5">{open.title}</p>
          <p className="text-base text-muted">{when(open.taken_at)} · tap anywhere to close</p>
        </div>
      )}
    </div>
  );
}
