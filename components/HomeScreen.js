"use client";

import { useEffect, useState } from "react";
import FlipClock from "./FlipClock";
import PrayerBand from "./PrayerBand";
import HomeStrip from "./HomeStrip";
import WeatherIcon from "./WeatherIcon";
import { useWeatherData } from "./WeatherProvider";
import { describeWeather } from "../lib/useWeather";
import { formatHijriArabic } from "../lib/hijriEvents";

function greeting(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// Ticks every second but only re-renders when the minute changes, so the flip
// lands on time without redrawing Home sixty times a minute.
function useMinute() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => {
      const d = new Date();
      setNow((p) => (p && p.getMinutes() === d.getMinutes() && p.getHours() === d.getHours() ? p : d));
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function HomeScreen({ onOpen }) {
  const now = useMinute();
  const w = useWeatherData();
  const wx = typeof w.code === "number" ? describeWeather(w.code) : null;

  return (
    <div data-ui="converted" className="h-full flex flex-col gap-5 px-8 pt-6 pb-2">
      <div className="shrink-0 flex items-start justify-between gap-8">
        <div>
          {now && <p className="day-only text-2xl text-muted mb-3">{greeting(now.getHours())}</p>}
          <div className="min-h-[176px]">{now && <FlipClock date={now} />}</div>
          {now && (
            <>
              <p className="mt-4 text-[28px] font-600 text-fg">
                {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
              </p>
              <p className="font-arabic text-3xl text-muted mt-1 text-left" dir="rtl" lang="ar">
                {formatHijriArabic(now)}
              </p>
            </>
          )}
        </div>

        <div className="text-right">
          {typeof w.temp === "number" ? (
            <>
              <div className="flex items-center justify-end gap-3">
                {wx && <WeatherIcon icon={wx.icon} size={64} />}
                <span className="font-title text-[80px] leading-none text-fg">{w.temp}°</span>
              </div>
              <p className="text-xl text-muted mt-2">
                {wx?.label}
                {w.city ? ` · ${w.city}` : ""}
              </p>
              {w.high != null && (
                <p className="text-xl text-muted">
                  High {w.high}° · Low {w.low}°
                </p>
              )}
            </>
          ) : (
            <p className="text-xl text-muted">
              {w.status === "error" ? "Weather unavailable" : "Loading weather…"}
            </p>
          )}
        </div>
      </div>

      <PrayerBand now={now} onOpen={() => onOpen("deen")} />
      <HomeStrip now={now} onOpen={onOpen} />
    </div>
  );
}
