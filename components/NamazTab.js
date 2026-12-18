"use client";

import { useState, useEffect } from "react";
import { usePrayerTimes, nextPrayer } from "../lib/usePrayerTimes";
import { AZAAN_ENABLED_KEY } from "./AzaanManager";
import SurahPlayer from "./SurahPlayer";
import NaatPlayer from "./NaatPlayer";
import DuaCards from "./DuaCards";
import RamadanView from "./RamadanView";

function to12h(t) {
  const [hh, mm] = t.split(":").map(Number);
  return `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}

function countdown(next) {
  if (next.hours > 0) return `${next.hours}h ${next.minutes}m`;
  return `${next.minutes} min`;
}

// Faith → Prayers: today's five times large, the countdown, and the Azaan
// on/off switch.
function PrayersView() {
  const { status, times } = usePrayerTimes();
  const [now, setNow] = useState(null);
  const [azaanOn, setAzaanOn] = useState(true);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    try {
      setAzaanOn(window.localStorage.getItem(AZAAN_ENABLED_KEY) !== "0");
    } catch {}
  }, []);

  function toggleAzaan() {
    const on = !azaanOn;
    setAzaanOn(on);
    try {
      window.localStorage.setItem(AZAAN_ENABLED_KEY, on ? "1" : "0");
    } catch {}
  }

  const next = times && now ? nextPrayer(times, now) : null;

  if (!times) {
    return (
      <p className="text-2xl text-muted pt-8">
        {status === "error" ? "Couldn't load prayer times — check the internet connection." : "Getting prayer times…"}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-[1.5fr_1fr] gap-5 h-full">
      <ul className="flex flex-col gap-3">
        {times.map((p, i) => {
          const isNext = next && next.activeIndex === i;
          return (
            <li
              key={p.name}
              className={`flex-1 rounded-3xl px-8 flex items-center gap-4 ${
                isNext ? "bg-inverse text-on-inverse" : "bg-surface border border-line shadow-tile text-fg"
              }`}
            >
              <span className="font-title text-4xl">{p.name}</span>
              {isNext && (
                <span className="text-base font-700 uppercase tracking-[0.18em] opacity-70">Next</span>
              )}
              <span className="ml-auto text-4xl font-600 tabular-nums">{to12h(p.time)}</span>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-5">
        <div className="flex-1 rounded-3xl bg-surface border border-line shadow-tile p-8 flex flex-col justify-center">
          <p className="text-base font-700 uppercase tracking-[0.18em] text-muted">Next prayer</p>
          {next && (
            <>
              <p className="font-title text-5xl text-fg mt-2">{next.nextName}</p>
              <p className="font-title text-7xl text-accent mt-4 leading-none">{countdown(next)}</p>
              <p className="text-xl text-muted mt-2">to go</p>
            </>
          )}
        </div>

        <button
          onClick={toggleAzaan}
          role="switch"
          aria-checked={azaanOn}
          className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex items-center gap-5 text-left active:scale-[0.99] transition"
        >
          <span className="flex-1">
            <span className="block text-2xl font-700 text-fg">Azaan alert</span>
            <span className="block text-base text-muted mt-1">
              Plays the adhan and shows a reminder at each prayer time.
            </span>
          </span>
          <span className={`relative shrink-0 w-24 h-14 rounded-full transition-colors ${azaanOn ? "bg-good" : "bg-raised"}`}>
            <span
              className={`absolute top-1 left-1 w-12 h-12 rounded-full bg-bg shadow-tile transition-transform ${
                azaanOn ? "translate-x-10" : ""
              }`}
            />
          </span>
        </button>

        <p className="text-base text-muted">Umm al-Qura times. Confirm with your local masjid.</p>
      </div>
    </div>
  );
}

export default function NamazTab({ view = "prayers" }) {
  return (
    <div data-ui="converted" className="h-full">
      {view === "ramadan" && <RamadanView />}
      {view === "prayers" && <PrayersView />}
      {view === "quran" && <SurahPlayer />}
      {view === "naats" && <NaatPlayer />}
      {view === "duas" && <DuaCards />}
    </div>
  );
}
