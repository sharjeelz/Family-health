"use client";

import { useEffect, useState } from "react";

// The night gate alert on the fridge: a silent banner with the photo, for a
// minute. Tapping it opens the cameras. Polling /api/gate is also what starts
// the server listening to the recorder (see lib/gateWatch.js).
const POLL_MS = 15000;

export default function GateAlert({ onOpen }) {
  const [alert, setAlert] = useState(null);
  const [dismissed, setDismissed] = useState(null);

  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const d = await (await fetch("/api/gate", { cache: "no-store" })).json();
        if (alive) setAlert(d.alert || null);
      } catch {}
    };
    check();
    const t = setInterval(check, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!alert || alert.id === dismissed) return null;

  const time = new Date(alert.at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="fixed top-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
      <button
        data-ui="converted"
        onClick={() => {
          setDismissed(alert.id);
          onOpen("cameras");
        }}
        className="pointer-events-auto pop-in w-full max-w-xl flex items-center gap-5 rounded-3xl bg-inverse text-on-inverse shadow-tile p-3 pr-6 text-left active:scale-[0.98] transition"
      >
        {alert.hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/gate/photo?id=${alert.id}`} alt="Front Street" className="w-44 h-28 rounded-2xl object-cover shrink-0" />
        ) : null}
        <span className="min-w-0">
          <span className="block text-base font-700 uppercase tracking-wider opacity-70">
            {alert.test ? "Test alert" : "Front of the house"}
          </span>
          <span className="block text-2xl font-700 leading-snug">Someone at the front</span>
          <span className="block text-base opacity-70">{time} · tap to open Cams</span>
        </span>
      </button>
    </div>
  );
}
