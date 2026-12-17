"use client";

import { useState, useEffect, useRef } from "react";
import { WATER_SCHEDULE } from "../lib/plan";
import { useLang, t } from "../lib/i18n";
import { playChime, installAudioArmer } from "../lib/audio";
import Banner from "./Banner";

const CHIME_KEY = "water-chime-v1";

const SCHEDULE_MIN = WATER_SCHEDULE.map((s) => {
  const [h, m] = s.time.split(":").map(Number);
  return h * 60 + m;
});

// Global (works on any tab): when a scheduled glass time passes while the app
// is open, show a dismissible toast and — if the chime is on — play a soft
// two-note chime.
export default function WaterReminder() {
  const { lang } = useLang();
  const [toast, setToast] = useState(false);
  const prevDueRef = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => installAudioArmer(), []);

  useEffect(() => {
    const check = () => {
      const d = new Date();
      const m = d.getHours() * 60 + d.getMinutes();
      const due = SCHEDULE_MIN.filter((x) => x <= m).length;
      // Fire only on a live crossing, not on first load / catch-up.
      if (prevDueRef.current !== null && due > prevDueRef.current) {
        let chimeOn = true;
        try {
          chimeOn = window.localStorage.getItem(CHIME_KEY) !== "0";
        } catch {}
        if (chimeOn) playChime();
        // Stays until tapped: a fridge screen is often glanced at minutes later.
        setToast(true);
      }
      prevDueRef.current = due;
    };
    check();
    const iv = setInterval(check, 30000);
    return () => {
      clearInterval(iv);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  if (!toast) return null;
  const ur = lang === "ur";

  return (
    <Banner
      label="Water"
      lines={[t("waterToast", lang)]}
      lineClassName={ur ? "font-urdu" : ""}
      onDismiss={() => setToast(false)}
    />
  );
}
