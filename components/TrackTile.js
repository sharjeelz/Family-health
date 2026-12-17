"use client";

import { useQuranPlayer, PlayPause } from "./QuranPlayer";

function fmt(t) {
  if (!t || isNaN(t)) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

// One surah or naat. The whole top row is the play/pause button; the one that
// is loaded turns dark and grows a seek bar.
export default function TrackTile({ track, title, subtitle, script, lang }) {
  const { activeId, playing, cur, dur, missing, toggle, seek } = useQuranPlayer();
  const active = activeId === track.id;
  const isPlaying = active && playing;
  const gone = missing[track.id];

  return (
    <div
      className={`rounded-3xl border p-4 flex flex-col gap-2 transition ${
        active ? "bg-inverse text-on-inverse border-transparent" : "bg-surface border-line shadow-tile text-fg"
      }`}
    >
      <button
        onClick={() => toggle(track)}
        disabled={gone}
        aria-label={`${isPlaying ? "Pause" : "Play"} ${title}`}
        className="flex items-center gap-4 text-left min-h-[64px] active:scale-[0.98] transition disabled:opacity-50"
      >
        <span
          className={`shrink-0 w-16 h-16 rounded-full flex items-center justify-center ${
            active ? "bg-accent text-on-inverse" : "bg-raised text-fg"
          }`}
        >
          <PlayPause playing={isPlaying} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-700 truncate">{title}</span>
          <span className={`block text-base truncate ${active ? "opacity-70" : "text-muted"}`}>
            {gone ? "Audio not added yet" : subtitle}
          </span>
        </span>
        <span dir="rtl" lang={lang} className="font-arabic text-3xl leading-normal shrink-0">
          {script}
        </span>
      </button>

      {active && !gone && (
        <div className="flex items-center gap-3">
          <span className="text-base tabular-nums w-14 text-right">{fmt(cur)}</span>
          <input
            type="range"
            min={0}
            max={dur || 0}
            step={1}
            value={cur}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label={`Seek within ${title}`}
            className="flex-1 h-16 accent-accent cursor-pointer"
          />
          <span className="text-base tabular-nums w-14">{fmt(dur)}</span>
        </div>
      )}
    </div>
  );
}
