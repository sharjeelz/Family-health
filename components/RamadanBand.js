"use client";

import { usePrayerTimes, nextPrayer } from "../lib/usePrayerTimes";
import { clock12, at } from "../lib/ramadan";

function left(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : `${m} min`;
}

// Home's prayer band during Ramadan: which day it is, when Sehri ends and Iftar
// begins, a countdown to whichever is next, and the next prayer in small type.
// Tapping it opens Faith → Ramadan.
export default function RamadanBand({ ramadan, onOpen }) {
  const { info, now, fajr, maghrib, next } = ramadan;
  const { times } = usePrayerTimes();
  const np = times && now ? nextPrayer(times, now) : null;
  const sehri = fajr && now ? clock12(at(now, fajr)) : "—";
  const iftar = maghrib && now ? clock12(at(now, maghrib)) : "—";

  return (
    <button
      onClick={onOpen}
      className="shrink-0 w-full min-h-[120px] rounded-3xl bg-surface border border-line shadow-tile px-8 flex items-center gap-8 text-left active:scale-[0.99] transition"
    >
      <div className="shrink-0">
        <p className="text-base font-700 uppercase tracking-[0.18em] text-accent">
          Ramadan{info.preview ? " · preview" : ""}
        </p>
        <p className="font-title text-5xl leading-tight text-fg">
          Day {info.day}
          <span className="font-sans text-2xl font-500 text-muted"> of {info.monthDays || 30}</span>
        </p>
        {np && (
          <p className="text-base text-muted">
            Next prayer {np.nextName} · {clock12(at(now, times[np.activeIndex].time))}
          </p>
        )}
      </div>

      <div className="flex gap-3">
        {[
          ["sehri", "Sehri ends", sehri],
          ["iftar", "Iftar", iftar],
        ].map(([kind, label, time]) => (
          <span
            key={kind}
            className={`rounded-2xl px-5 py-2 text-center ${
              next?.kind === kind ? "bg-inverse text-on-inverse" : "bg-raised text-muted"
            }`}
          >
            <span className="block text-base font-600">{label}</span>
            <b className="block text-2xl font-600">{time}</b>
          </span>
        ))}
      </div>

      <div className="ml-auto text-right">
        {next && now ? (
          <>
            <p className="font-title text-6xl leading-none text-accent">{left(next.at - now)}</p>
            <p className="text-base font-600 tracking-wider text-muted mt-1">
              {next.kind === "sehri" ? "TO SEHRI ENDING" : "TO IFTAR"}
            </p>
          </>
        ) : (
          <p className="text-xl text-muted">Loading times…</p>
        )}
      </div>
    </button>
  );
}
