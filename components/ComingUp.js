"use client";

import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import ScrollPanel from "./ScrollPanel";
import { comingUp } from "../lib/comingUp";
import { hijriArabic } from "../lib/hijriEvents";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function away(days) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 30) return `in ${days} days`;
  const m = Math.round(days / 30.44);
  return m <= 1 ? "in about a month" : `in about ${m} months`;
}

function title(x) {
  if (x.kind === "birthday") return x.daysAway === 0 ? `Happy birthday, ${x.name}!` : `${x.name}'s birthday`;
  if (x.kind === "anniversary") return x.daysAway === 0 ? `Happy anniversary, ${x.name}!` : `${x.name}'s anniversary`;
  return x.name;
}

const KIND = { birthday: "Birthday", anniversary: "Anniversary", occasion: "Islamic" };

// A crescent for the occasions, where the family's rows have a photo.
function Crescent() {
  return (
    <span className="shrink-0 w-[72px] h-[72px] rounded-full bg-raised flex items-center justify-center text-accent" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="w-9 h-9" fill="currentColor">
        <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
      </svg>
    </span>
  );
}

// Reminders → Coming up: birthdays, anniversaries and Islamic occasions in one
// list, soonest first. Anything today is highlighted.
export default function ComingUp() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;

  const list = comingUp(now);

  return (
    <section className="h-full rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
      <h2 className="font-title text-3xl text-fg mb-4">Coming up</h2>
      <ScrollPanel className="flex-1">
        <ul className="space-y-3">
          {list.map((x) => {
            const today = x.daysAway === 0;
            return (
              <li
                key={`${x.kind}-${x.name}`}
                className={`flex items-center gap-5 rounded-2xl px-4 py-3 ${
                  today ? "bg-inverse text-on-inverse" : "bg-raised text-fg"
                }`}
              >
                {x.kind === "occasion" ? <Crescent /> : <Avatar photo={x.photo} pos={x.pos} size={72} alt={x.name} />}
                <div className="min-w-0 flex-1">
                  <p className={`text-base font-700 uppercase tracking-[0.18em] ${today ? "opacity-70" : "text-muted"}`}>
                    {KIND[x.kind]}
                  </p>
                  <p className="text-2xl font-600 leading-snug truncate">{title(x)}</p>
                  <p className={`text-lg ${today ? "opacity-80" : "text-muted"}`}>
                    {DAYS[x.date.getDay()]} {x.date.getDate()} {MONTHS[x.date.getMonth()]}
                    {x.hijri && (
                      <span className="font-arabic ml-3" dir="rtl" lang="ar">
                        {hijriArabic(x.hijri, { suffix: false })}
                      </span>
                    )}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-lg font-700 px-4 py-1.5 rounded-full ${
                    today ? "bg-accent text-on-inverse" : x.daysAway === 1 ? "bg-accent/15 text-accent" : "text-muted"
                  }`}
                >
                  {away(x.daysAway)}
                </span>
              </li>
            );
          })}
        </ul>
      </ScrollPanel>
    </section>
  );
}
