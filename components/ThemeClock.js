"use client";

import { useEffect } from "react";
import { useWeatherData } from "./WeatherProvider";
import { resolveTheme } from "../lib/theme";

// Sets data-theme on <html> from the sun, and re-checks every minute. Renders
// nothing; the colour tokens in globals.css do the rest.
export default function ThemeClock() {
  const { sunrise, sunset } = useWeatherData();

  useEffect(() => {
    const apply = () => {
      const theme = resolveTheme({
        now: new Date(),
        sunrise,
        sunset,
        search: window.location.search,
      });
      const root = document.documentElement;
      if (root.dataset.theme !== theme) root.dataset.theme = theme;
    };
    apply();
    const t = setInterval(apply, 60000);
    return () => clearInterval(t);
  }, [sunrise, sunset]);

  return null;
}
