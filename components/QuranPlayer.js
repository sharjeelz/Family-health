"use client";

import { createContext, useContext, useRef, useState } from "react";
import { SURAHS, surahSrc } from "../lib/surahs";
import { NAATS, naatSrc } from "../lib/naats";

// A single, app-level audio player so recitation keeps playing when you switch
// tabs. The <audio> element and playback state live here (mounted once at the
// root); the Deen tab's list and the mini "now playing" bar both drive it.
//
// It carries naats as well as surahs. One element rather than two is the point:
// tapping a naat while Ya-Sin is playing stops the recitation instead of laying
// one over the other.
const Ctx = createContext(null);

// A track is either a surah or a naat. The id is unique across both lists, so
// "which one is playing" stays a single value.
function trackSrc(t) {
  return t.urdu ? naatSrc(t) : surahSrc(t);
}

function findTrack(id) {
  return SURAHS.find((x) => x.id === id) || NAATS.find((x) => x.id === id) || null;
}

export function useQuranPlayer() {
  return useContext(Ctx);
}

export function QuranPlayerProvider({ children, showNowPlaying = true }) {
  const audioRef = useRef(null);
  const activeIdRef = useRef(null);
  const [activeId, setActiveId] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [missing, setMissing] = useState({});

  function toggle(s) {
    const a = audioRef.current;
    if (!a) return;
    if (activeId === s.id) {
      if (playing) a.pause();
      else a.play().catch(() => {});
      return;
    }
    activeIdRef.current = s.id;
    setActiveId(s.id);
    setCur(0);
    setDur(0);
    a.src = trackSrc(s);
    a.play().catch(() => {
      setMissing((m) => ({ ...m, [s.id]: true }));
      activeIdRef.current = null;
      setActiveId(null);
      setPlaying(false);
    });
  }

  function seek(tSec) {
    const a = audioRef.current;
    if (a && dur) a.currentTime = tSec;
  }

  function stop() {
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    activeIdRef.current = null;
    setActiveId(null);
    setPlaying(false);
  }

  const value = { activeId, playing, cur, dur, missing, toggle, seek, stop };

  return (
    <Ctx.Provider value={value}>
      {children}
      {showNowPlaying && <NowPlaying />}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={() => setCur(audioRef.current?.currentTime || 0)}
        onLoadedMetadata={() => setDur(audioRef.current?.duration || 0)}
        onEnded={() => {
          setPlaying(false);
          activeIdRef.current = null;
          setActiveId(null);
        }}
        onError={() => {
          const id = activeIdRef.current;
          if (id) {
            setMissing((m) => ({ ...m, [id]: true }));
            activeIdRef.current = null;
            setActiveId(null);
            setPlaying(false);
          }
        }}
      />
    </Ctx.Provider>
  );
}

// Compact global control that appears whenever something is loaded.
function NowPlaying() {
  const { activeId, playing, toggle, stop } = useQuranPlayer();
  if (!activeId) return null;
  const s = findTrack(activeId);
  if (!s) return null;
  const isNaat = Boolean(s.urdu);

  // Sits just above the dock, bottom right.
  return (
    <div data-ui="converted" className="fixed right-6 bottom-[116px] z-30 w-[440px]">
      <div className="flex items-center gap-3 rounded-3xl bg-inverse text-on-inverse shadow-tile p-2 pr-2">
        <button
          onClick={() => toggle(s)}
          aria-label={playing ? "Pause" : "Play"}
          className="shrink-0 w-16 h-16 rounded-2xl bg-accent text-on-inverse flex items-center justify-center active:scale-[0.97] transition"
        >
          <PlayPause playing={playing} />
        </button>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-700 truncate">{isNaat ? s.title : s.name}</span>
          <span className="block text-base opacity-70 truncate">{isNaat ? s.by : s.meaning}</span>
        </span>
        <button
          onClick={stop}
          aria-label="Stop"
          className="shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center opacity-80 active:scale-[0.97] transition"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function PlayPause({ playing, size = 24 }) {
  return playing ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5l12 7-12 7V5z" />
    </svg>
  );
}
