"use client";

import { createContext, useContext } from "react";
import { useWeather } from "../lib/useWeather";

// One weather fetch for the whole app. Home, the section header and the
// day/night switch all read it, and each calling useWeather() would mean a
// location prompt and a request apiece.
const Ctx = createContext(null);

export function WeatherProvider({ children }) {
  const weather = useWeather();
  return <Ctx.Provider value={weather}>{children}</Ctx.Provider>;
}

export function useWeatherData() {
  return useContext(Ctx) || { status: "loading" };
}
