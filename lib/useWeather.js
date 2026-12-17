"use client";

import { useState, useEffect } from "react";

// Maps Open-Meteo WMO weather codes to a label + icon key we animate.
export function describeWeather(code) {
  if (code === 0) return { label: "Clear sky", icon: "sun" };
  if (code === 1 || code === 2) return { label: "Partly cloudy", icon: "partly" };
  if (code === 3) return { label: "Overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "Foggy", icon: "fog" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "rain" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "rain" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "snow" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", icon: "rain" };
  if (code >= 95) return { label: "Thunderstorm", icon: "storm" };
  return { label: "—", icon: "cloud" };
}

const CACHE_KEY = "weather-cache-v2";
const CITY_KEY = "weather-city-v1";

export function useWeather() {
  const [state, setState] = useState({
    status: "loading",
    temp: null,
    code: null,
    city: null,
    high: null,
    low: null,
    sunrise: null,
    sunset: null,
  });
  // The tablet is never reloaded, so refetch every half hour; otherwise the
  // morning's temperature would still be showing in the evening.
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setRefresh((n) => n + 1), 30 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let hasCache = false;

    // Show the last known weather instantly on reload, then refresh in the
    // background (stale-while-revalidate).
    try {
      const c = JSON.parse(window.localStorage.getItem(CACHE_KEY) || "null");
      if (c && typeof c.code === "number") {
        hasCache = true;
        setState({ status: "ready", ...c });
      }
    } catch {}

    async function fetchWeather(lat, lon, city) {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
          `&current=temperature_2m,weather_code` +
          `&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset` +
          `&forecast_days=1&timezone=auto`;
        const res = await fetch(url);
        const data = await res.json();
        if (cancelled) return;
        const d = data.daily;
        const fresh = {
          temp: Math.round(data.current.temperature_2m),
          code: data.current.weather_code,
          city: city || null,
          high: d ? Math.round(d.temperature_2m_max[0]) : null,
          low: d ? Math.round(d.temperature_2m_min[0]) : null,
          // "2026-08-21T05:31" — local time already, so just take the clock part.
          sunrise: d ? d.sunrise[0].slice(11, 16) : null,
          sunset: d ? d.sunset[0].slice(11, 16) : null,
        };
        setState({ status: "ready", ...fresh });
        try {
          window.localStorage.setItem(CACHE_KEY, JSON.stringify(fresh));
        } catch {}
      } catch {
        // keep showing cached data if the refresh fails
        if (!cancelled && !hasCache) setState((s) => ({ ...s, status: "error" }));
      }
    }

    // City name for the coordinates, from OpenStreetMap's Nominatim. (This used
    // to ask Open-Meteo's geocoding search, which only takes place names and
    // answered every lookup with a 400, so no city was ever shown.) The fridge
    // does not move, so the answer is kept and Nominatim is asked once per
    // place — well inside its one-request-a-second limit.
    async function reverseCity(lat, lon) {
      const spot = `${lat.toFixed(2)},${lon.toFixed(2)}`;
      try {
        const c = JSON.parse(window.localStorage.getItem(CITY_KEY) || "null");
        if (c && c.spot === spot && c.city) return c.city;
      } catch {}
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&zoom=10&accept-language=en`
        );
        if (!r.ok) return null;
        const a = (await r.json())?.address || {};
        const city = a.city || a.town || a.village || a.county || a.state || null;
        if (city) {
          try {
            window.localStorage.setItem(CITY_KEY, JSON.stringify({ spot, city }));
          } catch {}
        }
        return city;
      } catch {
        return null;
      }
    }

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          const city = await reverseCity(latitude, longitude);
          fetchWeather(latitude, longitude, city);
        },
        () => {
          // Permission denied or unavailable — fall back to a default (Riyadh).
          fetchWeather(24.7136, 46.6753, "Riyadh");
        },
        { timeout: 8000 }
      );
    } else {
      fetchWeather(24.7136, 46.6753, "Riyadh");
    }

    return () => {
      cancelled = true;
    };
  }, [refresh]);

  return state;
}
