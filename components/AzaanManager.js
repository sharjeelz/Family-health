"use client";

import { useState, useEffect, useRef } from "react";
import { usePrayerTimes, nextPrayer } from "../lib/usePrayerTimes";
import { armAudio } from "../lib/audio";
import { publishAudioLocked } from "../lib/audioState";

// localStorage key: whether the azaan alert is enabled (default: on).
export const AZAAN_ENABLED_KEY = "azaan-enabled-v1";

const ARABIC_CALL = {
  Fajr: "حَيَّ عَلَى الصَّلَاة، الصَّلَاةُ خَيْرٌ مِنَ النَّوْم",
  Dhuhr: "حَيَّ عَلَى الصَّلَاة",
  Asr: "حَيَّ عَلَى الصَّلَاة",
  Maghrib: "حَيَّ عَلَى الصَّلَاة",
  Isha: "حَيَّ عَلَى الصَّلَاة",
};

// How late the azaan may still fire if a tick was throttled away.
const CATCHUP_MIN = 5;

const AUTO_DISMISS_MS = 5 * 60 * 1000; // close popup after 5 min if untouched

function pad(n) {
  return String(n).padStart(2, "0");
}
function dayKey(d, name) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${name}`;
}

// Persisted so a remount cannot replay a prayer that already fired.
const FIRED_KEY = "azaan-fired-v1";

function alreadyFired(key) {
  try {
    return JSON.parse(window.localStorage.getItem(FIRED_KEY) || "{}")[key] === true;
  } catch {
    return false;
  }
}

function markFired(key) {
  try {
    const all = JSON.parse(window.localStorage.getItem(FIRED_KEY) || "{}");
    all[key] = true;
    // Keep only today's keys so this cannot grow without bound. Derived from
    // the clock, not from `key` — pruning against the key being written would
    // let an off-day key wipe today's guards and allow a repeat fire.
    const d = new Date();
    const today = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const pruned = Object.fromEntries(
      Object.entries(all).filter(([k]) => k.startsWith(today))
    );
    window.localStorage.setItem(FIRED_KEY, JSON.stringify(pruned));
  } catch {}
}

// A short trail of what actually fired, so an unexpected azaan can be traced
// instead of guessed at. Read it with:
//   JSON.parse(localStorage.getItem("azaan-log-v1"))
const LOG_KEY = "azaan-log-v1";

function logFire(name, reason) {
  try {
    const log = JSON.parse(window.localStorage.getItem(LOG_KEY) || "[]");
    log.unshift({ at: new Date().toISOString(), name, reason });
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 40)));
  } catch {}
}

export default function AzaanManager() {
  const { status, times } = usePrayerTimes();
  const [active, setActive] = useState(null); // { name, blocked } while popup is up
  const [audioReady, setAudioReady] = useState(false);
  const [enabled, setEnabled] = useState(true);

  const firedRef = useRef(null); // dayKey of the last prayer we fired for
  const unlockedRef = useRef(false); // audio only ever needs unlocking once
  const timesRef = useRef(null); // latest times, for handlers bound once at mount
  const activeRef = useRef(null); // name of whatever last asked to play
  const dismissRef = useRef(null);
  const audioElRef = useRef(null); // one reusable <audio> element
  const ctxRef = useRef(null); // one reusable AudioContext for the chime fallback

  // --- audio helpers -------------------------------------------------------
  function getAudioEl() {
    if (!audioElRef.current) {
      const a = new Audio("/adhan.mp3");
      a.preload = "auto";
      // Catch-all: every actual playback is recorded, whatever started it, with
      // whether it was muted. This is the ground truth for tracing an adhan
      // that plays when it should not — no path can bypass it.
      a.addEventListener("play", () => {
        logFire(activeRef.current || "(none)", a.muted ? "element play (muted)" : "ELEMENT PLAY — AUDIBLE");
      });
      audioElRef.current = a;
    }
    return audioElRef.current;
  }

  // Must run inside a user gesture the first time (browser autoplay policy).
  //
  // This primes the element by playing it muted and pausing straight away. Two
  // overlapping calls used to be audible: the first call's promise would
  // un-mute the shared element while the second call's playback was still in
  // flight, so a tap could set the adhan off at any time of day. It now runs
  // once, and never un-mutes anything that might still be playing.
  function unlockAudio() {
    if (unlockedRef.current) {
      setAudioReady(true);
      return;
    }
    unlockedRef.current = true;
    activeRef.current = "unlock";
    logFire("unlock", "unlockAudio() — first user gesture");
    try {
      const a = getAudioEl();
      a.muted = true;
      const settle = () => {
        a.pause();
        a.currentTime = 0;
        a.muted = false;
      };
      const p = a.play();
      if (p && p.then) {
        p.then(settle).catch(settle);
      } else {
        settle();
      }
    } catch {}
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!ctxRef.current) ctxRef.current = new AC();
        if (ctxRef.current.state === "suspended") ctxRef.current.resume();
      }
    } catch {}
    armAudio(); // also arm the shared engine used by the water chime
    setAudioReady(true);
  }

  function chime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctxRef.current) ctxRef.current = new AC();
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const notes = [523.25, 659.25, 783.99, 659.25];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = f;
        const start = ctx.currentTime + i * 0.6;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.25, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.62);
      });
    } catch {}
  }

  function stopAudio() {
    try {
      const a = audioElRef.current;
      if (a) {
        a.pause();
        a.currentTime = 0;
      }
    } catch {}
  }

  // Attempt to play the adhan; fall back to the chime and flag if blocked.
  function playAdhan() {
    try {
      const a = getAudioEl();
      a.muted = false;
      a.currentTime = 0;
      const p = a.play();
      if (p && p.then) {
        p.then(() => {
          setActive((s) => (s ? { ...s, blocked: false } : s));
        }).catch(() => {
          chime();
          setActive((s) => (s ? { ...s, blocked: true } : s));
        });
      }
    } catch {
      chime();
      setActive((s) => (s ? { ...s, blocked: true } : s));
    }
  }

  // --- popup lifecycle -----------------------------------------------------
  function close() {
    stopAudio();
    if (dismissRef.current) {
      clearTimeout(dismissRef.current);
      dismissRef.current = null;
    }
    setActive(null);
  }

  function trigger(name) {
    activeRef.current = name;
    logFire(name, "trigger()");
    stopAudio();
    setActive({ name, blocked: false });
    playAdhan();
    if (dismissRef.current) clearTimeout(dismissRef.current);
    dismissRef.current = setTimeout(close, AUTO_DISMISS_MS);
  }

  // Play button inside the popup — a real gesture, so this always makes sound.
  function playNow() {
    activeRef.current = "manual";
    logFire("manual", "playNow() — popup play button");
    unlockAudio();
    stopAudio();
    const a = getAudioEl();
    a.muted = false;
    a.currentTime = 0;
    const p = a.play();
    if (p && p.then) {
      p.then(() => setActive((s) => (s ? { ...s, blocked: false } : s))).catch(() => chime());
    }
  }

  // --- effects -------------------------------------------------------------
  // Keep a ref in step so the mount-bound listener below can read current times
  // without being re-registered (re-registering is what caused the tap bug).
  useEffect(() => {
    timesRef.current = times;
  }, [times]);

  // Reflect the on/off setting (for the "enable sound" prompt).
  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(AZAAN_ENABLED_KEY) !== "0");
    } catch {}
  }, [active]);

  // Unlock audio on the first user interaction of the session.
  useEffect(() => {
    let demo = false;
    try {
      demo = new URLSearchParams(window.location.search).get("demoazaan") === "1";
    } catch {}

    function onFirst() {
      unlockAudio();
      if (demo) {
        const t = timesRef.current;
        const name = t ? nextPrayer(t, new Date())?.nextName || "Dhuhr" : "Dhuhr";
        logFire(name, "demo (?demoazaan=1)");
        trigger(name);
      }
    }

    const evts = ["pointerdown", "touchstart", "keydown", "click"];
    evts.forEach((e) => window.addEventListener(e, onFirst, { once: true, passive: true }));
    return () => evts.forEach((e) => window.removeEventListener(e, onFirst));
    // Deliberately not keyed on `times`: re-arming on every refresh let the
    // unlock run repeatedly, which is what made the adhan play on a tap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Watch the clock and fire when a prayer minute arrives.
  useEffect(() => {
    if (status !== "ready" || !times) return;

    function checkNow() {
      let on = true;
      try {
        on = window.localStorage.getItem(AZAAN_ENABLED_KEY) !== "0";
      } catch {}
      if (!on) return;

      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      for (const p of times) {
        const [ph, pm] = p.time.slice(0, 5).split(":").map(Number);
        if (Number.isNaN(ph) || Number.isNaN(pm)) continue;
        // A short catch-up window rather than an exact-minute match: a kiosk
        // browser throttles timers when the screen dims, and a skipped tick
        // used to mean the azaan was missed entirely. Still fires once per
        // prayer per day — the persisted guard sees to that.
        const lateBy = nowMin - (ph * 60 + pm);
        if (lateBy < 0 || lateBy > CATCHUP_MIN) continue;

        const key = dayKey(now, p.name);
        if (firedRef.current === key || alreadyFired(key)) break;
        firedRef.current = key;
        markFired(key);
        logFire(p.name, `scheduled ${p.time.slice(0, 5)}${lateBy > 0 ? ` (catch-up, ${lateBy}m late)` : ""}`);
        trigger(p.name);
        break;
      }
    }

    checkNow();
    const t = setInterval(checkNow, 15000);
    return () => clearInterval(t);
  }, [status, times]);

  useEffect(() => () => close(), []);

  // The first touch anywhere unlocks sound (see above). Until then the section
  // header shows a speaker-off icon, so a kiosk nobody has touched says so.
  useEffect(() => {
    publishAudioLocked(enabled && !audioReady);
  }, [enabled, audioReady]);

  return (
    <>
      {active && (
        <div
          data-hold-home
          className="fixed inset-0 z-50 flex items-center justify-center p-6 scrim backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Time for ${active.name} prayer`}
        >
          <div className="pop-in relative w-full max-w-md overflow-hidden rounded-[2rem] bg-bg border border-line text-fg shadow-tile">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                background:
                  "radial-gradient(120% 70% at 50% 0%, rgba(90,132,101,0.35), transparent 60%)",
              }}
            />

            <div className="relative flex flex-col items-center text-center px-8 pt-9 pb-8">
              <MosqueScene />

              <p className="text-good font-800 text-base uppercase tracking-[0.22em] mt-6">
                It's time for
              </p>
              <p className="font-display text-5xl font-700 mt-1">{active.name}</p>

              <p dir="rtl" lang="ar" className="font-arabic text-2xl text-fg/90 mt-4 leading-loose">
                {ARABIC_CALL[active.name] || "حَيَّ عَلَى الصَّلَاة"}
              </p>
              <p className="text-muted font-600 text-lg mt-1">Hayya ‘ala as-salah</p>

              {active.blocked && (
                <p className="text-accent font-700 text-base mt-4">
                  Sound was blocked by the browser.
                </p>
              )}

              {/* Play only appears when the browser actually blocked the
                  sound. While the adhan is already playing it is a trap: it
                  reads as "play the adhan" and starts a second one over the
                  top of the first. Dismiss is the only thing to do then. */}
              <div className="flex items-center gap-2 mt-7">
                {active.blocked && (
                  <button
                    onClick={playNow}
                    className="rounded-2xl bg-accent text-white font-800 px-6 py-3 text-lg active:scale-95 transition"
                  >
                    Play
                  </button>
                )}
                <button
                  onClick={close}
                  className="rounded-2xl bg-good text-white font-800 px-6 py-3 text-lg active:scale-95 transition"
                >
                  Stop &amp; dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Islamic scene: a mosque silhouette with dome, minarets, crescent moon and
// stars — drawn inline (no external image needed).
function MosqueScene() {
  return (
    <svg width="150" height="120" viewBox="0 0 150 120" aria-hidden="true">
      {/* A true crescent, cut with a mask. It used to be a gold disc covered
          by a circle in the card's colour, which showed as a dark blob once
          the card turned light by day. */}
      <defs>
        <mask id="azaan-crescent">
          <rect width="150" height="120" fill="white" />
          <circle cx="123" cy="21" r="10" fill="black" />
        </mask>
      </defs>
      <g className="wx-pulse" style={{ transformOrigin: "118px 24px" }}>
        <circle cx="118" cy="24" r="12" fill="#F5B841" mask="url(#azaan-crescent)" />
      </g>
      {[
        [28, 20],
        [46, 32],
        [92, 16],
      ].map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 3} L${x + 1} ${y - 1} L${x + 3} ${y} L${x + 1} ${y + 1} L${x} ${y + 3} L${x - 1} ${y + 1} L${x - 3} ${y} L${x - 1} ${y - 1} Z`}
          fill="#F5B841"
          className="wx-flash"
          style={{ animationDelay: `${i * 0.6}s` }}
        />
      ))}
      {[34, 116].map((x, i) => (
        <g key={i} fill="#5A8465">
          <rect x={x - 3} y="52" width="6" height="52" rx="2" />
          <path d={`M${x} 40 L${x + 5} 52 L${x - 5} 52 Z`} />
          <circle cx={x} cy="38" r="3" fill="#F5B841" />
        </g>
      ))}
      <rect x="45" y="66" width="60" height="40" rx="2" fill="#456B4F" />
      <path d="M45 66 Q75 34 105 66 Z" fill="#5A8465" />
      <path d="M75 30 L75 40" stroke="#F5B841" strokeWidth="2" />
      <circle cx="75" cy="28" r="3.5" fill="#F5B841" />
      <path d="M67 106 L67 86 Q75 76 83 86 L83 106 Z" fill="#2C2419" />
      <rect x="24" y="104" width="102" height="4" rx="2" fill="#3D3428" />
    </svg>
  );
}
