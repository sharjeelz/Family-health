"use client";

import { useState, useEffect, useRef } from "react";
import { playSound } from "../lib/audio";
import { soundById } from "../lib/sounds";
import Banner from "./Banner";
import { useSharedList } from "../lib/useSharedList";

const FIRED = "reminder-fired-v1";
const WDAY = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

function loadJSON(k, fb) {
  try {
    return JSON.parse(window.localStorage.getItem(k) || JSON.stringify(fb));
  } catch {
    return fb;
  }
}
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// Global: fires an alert (chime + banner) when a timed reminder comes due, on
// any tab. Only tracks "fired" state (separate key) — never edits the list.
//
// Repeating reminders used to require an exact hh:mm match. On a wall tablet
// the browser throttles timers whenever the screen dims or Android dozes, so a
// skipped tick meant the reminder was missed for the day. A short catch-up
// window covers that: still fires once, just possibly a minute or two late.
const CATCHUP_MIN = 5;
export default function ReminderWatcher() {
  const [toast, setToast] = useState(null); // { texts: [] }
  const timer = useRef(null);
  // The list is on the server now (shared with Telegram's /remind); the check
  // below runs on its own clock, so it reads the latest copy through a ref.
  const { items: shared } = useSharedList("reminders");
  const itemsRef = useRef([]);
  itemsRef.current = shared;

  useEffect(() => {
    const check = () => {
      const items = itemsRef.current;
      const fired = loadJSON(FIRED, {});
      const now = new Date();
      const tk = dayKey(now);
      const due = [];
      let changed = false;

      for (const r of items) {
        if (!r.time || r.done) continue;
        if (r.repeat === "once") {
          if (fired[r.id] !== "fired" && r.due && now.getTime() >= r.due) {
            due.push(r);
            fired[r.id] = "fired";
            changed = true;
          }
        } else {
          const dayOk = r.repeat === "daily" || (r.repeat in WDAY && now.getDay() === WDAY[r.repeat]);
          const [rh, rm] = String(r.time).split(":").map(Number);
          const lateBy =
            Number.isNaN(rh) || Number.isNaN(rm)
              ? null
              : now.getHours() * 60 + now.getMinutes() - (rh * 60 + rm);
          const inWindow = lateBy !== null && lateBy >= 0 && lateBy <= CATCHUP_MIN;
          if (dayOk && inWindow && fired[r.id] !== tk) {
            due.push(r);
            fired[r.id] = tk;
            changed = true;
          }
        }
      }

      if (changed) {
        try {
          window.localStorage.setItem(FIRED, JSON.stringify(fired));
        } catch {}
      }
      if (due.length) {
        due.forEach((r) => playSound(soundById(r.sound)));
        // Stays until tapped, and a second batch adds to whatever is showing.
        setToast((prev) => ({ texts: [...(prev?.texts || []), ...due.map((r) => r.text)] }));
      }
    };

    check();
    const iv = setInterval(check, 20000);
    return () => {
      clearInterval(iv);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!toast) return null;

  return <Banner label="Reminder" lines={toast.texts} onDismiss={() => setToast(null)} />;
}
