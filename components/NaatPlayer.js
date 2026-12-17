"use client";

import { NAATS } from "../lib/naats";
import TrackTile from "./TrackTile";

// Faith → Naats. Shares the app-level player with the surahs, so starting a
// naat stops any recitation rather than playing over the top of it.
export default function NaatPlayer() {
  return (
    <div className="grid grid-cols-3 gap-4 content-start items-start">
      {NAATS.map((n) => (
        <TrackTile key={n.id} track={n} title={n.title} subtitle={n.by} script={n.urdu} lang="ur" />
      ))}
    </div>
  );
}
