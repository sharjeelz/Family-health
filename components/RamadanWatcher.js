"use client";

import { useEffect, useState } from "react";
import Banner from "./Banner";
import { alertsDue, clock12 } from "../lib/ramadan";
import { playChime } from "../lib/audio";

const FIRED = "ramadan-fired-v1";

// On the fridge: a gentle chime and a banner 30 minutes before Sehri ends, once
// a day. (The family group gets the same in Telegram from the server, plus an
// Iftar reminder; at Maghrib the Azaan plays as on any day.)
export default function RamadanWatcher({ ramadan }) {
  const { info, now, fajr, maghrib } = ramadan;
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    if (!now || !fajr || !maghrib || !info.active) return;
    const sehri = alertsDue(now, { fajr, maghrib }, info).find((a) => a.kind === "sehri");
    if (!sehri) return;
    let fired = {};
    try {
      fired = JSON.parse(window.localStorage.getItem(FIRED) || "{}");
    } catch {}
    if (fired[sehri.key]) return;
    try {
      window.localStorage.setItem(FIRED, JSON.stringify({ [sehri.key]: true }));
    } catch {}
    playChime();
    setBanner(`Sehri ends in 30 minutes — ${clock12(sehri.at)}`);
  }, [now, fajr, maghrib, info]);

  if (!banner) return null;
  return <Banner label="Ramadan" lines={[banner]} onDismiss={() => setBanner(null)} />;
}
