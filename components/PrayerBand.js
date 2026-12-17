"use client";

import { usePrayerTimes, nextPrayer } from "../lib/usePrayerTimes";

// Prayer times are unambiguous by position, so the meridiem is dropped.
function hm12(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`;
}

function countdown(next) {
  if (next.hours > 0) return `${next.hours}h ${next.minutes}m`;
  return `${next.minutes} min`;
}

// The next prayer, all five times, and how long to go. Tapping opens Faith.
export default function PrayerBand({ now, onOpen }) {
  const { status, times } = usePrayerTimes();
  const next = times && now ? nextPrayer(times, now) : null;

  return (
    <button
      onClick={onOpen}
      className="shrink-0 w-full min-h-[120px] rounded-3xl bg-surface border border-line shadow-tile px-8 flex items-center gap-8 text-left active:scale-[0.99] transition"
    >
      {next ? (
        <>
          <div className="shrink-0">
            <p className="text-base font-700 uppercase tracking-[0.18em] text-muted">Next prayer</p>
            <p className="font-title text-5xl leading-tight text-fg">
              {next.nextName}{" "}
              <span className="font-sans text-2xl font-500 text-muted">{hm12(times[next.activeIndex].time)}</span>
            </p>
          </div>
          <div className="flex gap-2">
            {times.map((p, i) => (
              <span
                key={p.name}
                className={`rounded-xl px-4 py-2 text-center text-base font-600 ${
                  i === next.activeIndex ? "bg-inverse text-on-inverse" : "bg-raised text-muted"
                }`}
              >
                {p.name}
                <b className="block text-xl font-500">{hm12(p.time)}</b>
              </span>
            ))}
          </div>
          <div className="ml-auto text-right">
            <p className="font-title text-6xl leading-none text-accent">{countdown(next)}</p>
            <p className="text-base font-600 tracking-wider text-muted mt-1">TO GO</p>
          </div>
        </>
      ) : (
        <p className="text-2xl text-muted">
          {status === "error" ? "Prayer times unavailable — check the internet" : "Loading prayer times…"}
        </p>
      )}
    </button>
  );
}
