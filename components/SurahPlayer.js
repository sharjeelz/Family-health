"use client";

import { SURAHS } from "../lib/surahs";
import TrackTile from "./TrackTile";

// Faith → Quran. Playback is the app-level QuranPlayer, so it keeps going when
// you switch sections.
export default function SurahPlayer() {
  return (
    <div className="grid grid-cols-3 gap-4 content-start items-start">
      {SURAHS.map((s) => (
        <TrackTile
          key={s.id}
          track={s}
          title={`${s.num}. ${s.name}`}
          subtitle={s.meaning}
          script={s.arabic}
          lang="ar"
        />
      ))}
    </div>
  );
}
