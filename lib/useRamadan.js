"use client";

import { useCallback, useEffect, useState } from "react";
import { usePrayerTimes } from "./usePrayerTimes";
import { ramadanInfo, nextFastEvent } from "./ramadan";

// Ramadan as the tablet sees it: today's prayer times (already cached by
// usePrayerTimes), the server's moon-sighting shift, and `?ramadan=12` to
// preview a day. Re-evaluated every 30 seconds so the switch at Maghrib and
// the countdown stay current.
export function useRamadan() {
  const { times } = usePrayerTimes();
  const [now, setNow] = useState(null);
  const [shift, setShift] = useState(0);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    setNow(new Date());
    setPreview(Number(new URLSearchParams(window.location.search).get("ramadan")) || null);
    const t = setInterval(() => setNow(new Date()), 30000);
    // The shift rarely changes; check it every ten minutes. This poll is also
    // what starts the server's Sehri/Iftar Telegram reminders.
    const load = () =>
      fetch("/api/ramadan", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => d.ok && setShift(d.shift || 0))
        .catch(() => {});
    load();
    const s = setInterval(load, 10 * 60 * 1000);
    return () => {
      clearInterval(t);
      clearInterval(s);
    };
  }, []);

  const get = (name) => times?.find((p) => p.name === name)?.time?.slice(0, 5) || null;
  const fajr = get("Fajr");
  const maghrib = get("Maghrib");
  if (!now) return { info: { active: false }, now: null, fajr, maghrib, next: null };
  const info = ramadanInfo(now, { maghrib, shift, preview });
  const next = fajr && maghrib ? nextFastEvent(now, { fajr, maghrib }) : null;
  return { info, now, fajr, maghrib, next };
}

// This year's fasts and juz counts, with changes saved to the server.
export function useRamadanData(year) {
  const [data, setData] = useState({ fasts: [], quran: {} });
  const [error, setError] = useState(null);

  const apply = (d) => {
    if (!d.ok) throw new Error(d.error || "Could not reach the server");
    setData({ fasts: d.fasts || [], quran: d.quran || {} });
    setError(null);
  };

  useEffect(() => {
    if (!year) return;
    let alive = true;
    const load = () =>
      fetch(`/api/ramadan?year=${year}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => alive && apply(d))
        .catch((e) => alive && setError(e.message));
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [year]);

  const post = useCallback(
    (body) =>
      fetch("/api/ramadan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, ...body }),
      })
        .then((r) => r.json())
        .then(apply)
        .catch((e) => setError(e.message)),
    [year]
  );

  const setFast = useCallback(
    (day, person, status) => {
      setData((d) => ({
        ...d,
        fasts: [...d.fasts.filter((f) => !(f.day === day && f.person === person)), ...(status ? [{ day, person, status }] : [])],
      }));
      return post({ kind: "fast", day, person, status });
    },
    [post]
  );

  const addJuz = useCallback(
    (person, delta) => {
      setData((d) => ({
        ...d,
        quran: { ...d.quran, [person]: Math.max(0, Math.min(30, (d.quran[person] || 0) + delta)) },
      }));
      return post({ kind: "juz", person, delta });
    },
    [post]
  );

  return { ...data, error, setFast, addJuz };
}
