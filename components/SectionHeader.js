"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";
import { useWeatherData } from "./WeatherProvider";
import { useAudioLocked } from "../lib/audioState";
import { shortClock } from "../lib/clock";

// Title on the left; the time and temperature on the right so they are on every
// screen. Home has no header: its big clock is the header.
export default function SectionHeader({ title }) {
  const [now, setNow] = useState(null);
  const { temp } = useWeatherData();
  const audioLocked = useAudioLocked();

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  return (
    <header data-ui="converted" className="shrink-0 h-[88px] flex items-center gap-6 px-8">
      <h1 className="font-title text-[40px] leading-none text-fg">{title}</h1>
      <div className="ml-auto flex items-center gap-5 text-2xl font-600 text-fg">
        {audioLocked && (
          // Any touch unlocks sound; this only says that it is still off.
          <span
            className="w-16 h-16 rounded-2xl bg-raised text-muted flex items-center justify-center"
            title="Sound is off until the screen is touched"
          >
            <Icon name="speaker-off" className="w-7 h-7" />
            <span className="sr-only">Sound is off until the screen is touched</span>
          </span>
        )}
        {now && <span>{shortClock(now)}</span>}
        {typeof temp === "number" && <span className="text-muted">{temp}°</span>}
      </div>
    </header>
  );
}
