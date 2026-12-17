"use client";

import { useState, useEffect } from "react";
import { upcomingEvents } from "../lib/calendar";
import ScrollPanel from "./ScrollPanel";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtRange(start, finish, showYear) {
  const a = `${MON[start.getMonth()]} ${start.getDate()}`;
  if (finish.getTime() === start.getTime()) {
    return showYear ? `${a}, ${start.getFullYear()}` : a;
  }
  const sameMonth =
    start.getMonth() === finish.getMonth() && start.getFullYear() === finish.getFullYear();
  const b = sameMonth ? `${finish.getDate()}` : `${MON[finish.getMonth()]} ${finish.getDate()}`;
  return `${a}–${b}`;
}

// Colour bar by rough category, from the title.
function bar(title) {
  const t = title.toLowerCase();
  // Order matters: "Eid Al-Fitr Holiday" must read as a holiday, not fall
  // through to the catch-all because a later rule happened to match first.
  if (/holiday|break|vacation|eid|hajj/.test(t)) return "bg-accent";
  if (/exam|pre-board|preparatory leave|quizz|revision|result/.test(t)) return "bg-accent";
  if (/test series|ptm|parents teacher conference/.test(t)) return "bg-good";
  if (/semester|ay \d{4}|re-opens|classes|academic session|teachers return/.test(t)) return "bg-good";
  return "bg-line";
}

function countdown(start, finish, today) {
  if (start <= today && today <= finish) return { label: "Now", cls: "bg-good text-on-inverse" };
  const days = Math.round((start - today) / 86400000);
  if (days === 0) return { label: "Today", cls: "bg-good text-on-inverse" };
  if (days === 1) return { label: "Tomorrow", cls: "bg-accent text-on-inverse" };
  return { label: `in ${days} days`, cls: "bg-raised text-muted" };
}

// School → Events, left: what is coming up, soonest first.
export default function SchoolEvents() {
  const [today, setToday] = useState(null);
  useEffect(() => {
    const d = new Date();
    setToday(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
  }, []);

  if (!today) return null;
  // Fifteen rather than five: the calendar carries activities as well as term
  // dates, so a short list would stop in the middle of next week.
  const events = upcomingEvents(today, 15);
  const thisYear = today.getFullYear();

  return (
    <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
      <h2 className="font-title text-3xl text-fg">Coming up</h2>
      <p className="text-base text-muted mb-4">From the school calendar (2026–27).</p>

      {events.length === 0 ? (
        <p className="text-xl text-muted py-4">No upcoming events on the calendar.</p>
      ) : (
        <ScrollPanel className="flex-1">
          <ul className="space-y-3">
            {events.map((e, i) => {
              const c = countdown(e.start, e.finish, today);
              return (
                <li key={i} className="flex items-center gap-4 rounded-2xl bg-raised px-4 py-3">
                  <span className={`shrink-0 w-1.5 self-stretch rounded-full ${bar(e.title)}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xl font-600 text-fg leading-snug">{e.title}</p>
                    <p className="text-base text-muted">
                      {fmtRange(e.start, e.finish, e.start.getFullYear() !== thisYear)}
                    </p>
                  </div>
                  <span className={`shrink-0 text-base font-700 px-3 py-1 rounded-full ${c.cls}`}>{c.label}</span>
                </li>
              );
            })}
          </ul>
        </ScrollPanel>
      )}
    </section>
  );
}
