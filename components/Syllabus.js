"use client";

import { useState, useEffect } from "react";
import { SYLLABUS } from "../lib/syllabusData";
import ScrollPanel from "./ScrollPanel";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseISO(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// School → Syllabus: weeks down the left, the chosen week's work on the right.
// Weeks that ended more than two weeks ago are hidden.
export default function Syllabus() {
  const [childKey, setChildKey] = useState("zohaib");
  const [today, setToday] = useState(null);
  const [picked, setPicked] = useState(null); // null = follow the current week

  useEffect(() => {
    const d = new Date();
    setToday(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
  }, []);

  const data = SYLLABUS[childKey];

  let weeks = data.weeks;
  let currentWeek = null;
  if (today) {
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() - 14);
    weeks = data.weeks.filter((w) => !w.end || parseISO(w.end) >= cutoff);
    for (const w of weeks) {
      if (w.start && w.end && parseISO(w.start) <= today && today <= parseISO(w.end)) {
        currentWeek = w.week;
        break;
      }
    }
    if (currentWeek == null) {
      const up = weeks.find((w) => w.start && parseISO(w.start) > today);
      currentWeek = up ? up.week : weeks.length ? weeks[0].week : null;
    }
  }

  const shownWeek = weeks.find((w) => w.week === (picked ?? currentWeek)) || null;

  // The syllabus PDFs cover a term at a time. Say when ours runs out, rather
  // than leaving an empty list that looks broken.
  const lastEnd = data.weeks.reduce((m, w) => (w.end && w.end > m ? w.end : m), "");
  const lastEndLabel = lastEnd ? (() => {
    const d = parseISO(lastEnd);
    return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  })() : null;

  function badge(w) {
    if (!today || !w.start) return null;
    const s = parseISO(w.start);
    const e = parseISO(w.end || w.start);
    if (s <= today && today <= e) return { t: "This week", c: "bg-good text-on-inverse" };
    const days = Math.round((s - today) / 86400000);
    if (days > 0) return { t: days === 1 ? "Tomorrow" : `in ${days} days`, c: "bg-raised text-muted" };
    return { t: "Done", c: "bg-raised text-muted" };
  }

  return (
    <div className="grid grid-cols-[380px_1fr] gap-5 h-full">
      <div className="flex flex-col gap-4 min-h-0">
        <div className="flex gap-2 rounded-2xl bg-raised p-1.5">
          {Object.entries(SYLLABUS).map(([k, c]) => (
            <button
              key={k}
              onClick={() => {
                setChildKey(k);
                setPicked(null);
              }}
              aria-pressed={k === childKey}
              className={`flex-1 h-16 rounded-xl text-xl font-600 transition active:scale-[0.97] ${
                k === childKey ? "bg-inverse text-on-inverse" : "text-muted"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {weeks.length > 0 && (
          <ScrollPanel className="flex-1">
            <ul className="space-y-2">
              {weeks.map((w) => {
                const b = badge(w);
                const on = shownWeek && shownWeek.week === w.week;
                return (
                  <li key={w.week}>
                    <button
                      onClick={() => setPicked(w.week)}
                      className={`w-full min-h-[64px] rounded-2xl px-5 flex items-center gap-3 text-left transition active:scale-[0.98] ${
                        on ? "bg-inverse text-on-inverse" : "bg-surface border border-line text-fg"
                      }`}
                    >
                      <span className="text-xl font-700">Week {w.week}</span>
                      <span className={`text-base truncate ${on ? "opacity-70" : "text-muted"}`}>
                        {w.month} {w.dates}
                      </span>
                      {b && <span className={`ml-auto shrink-0 text-base font-600 px-3 py-0.5 rounded-full ${b.c}`}>{b.t}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </ScrollPanel>
        )}

        {/* Urdu-script subjects don't parse cleanly; open the real PDF page. */}
        {data.pdfSubjects?.length > 0 && (
          <div className="mt-auto">
            <p className="text-base text-muted mb-2">Urdu-script subjects — open the page</p>
            <div className="flex flex-wrap gap-2">
              {data.pdfSubjects.map((s) => (
                <a
                  key={s.name}
                  href={`${data.pdf}#page=${s.page}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[64px] min-w-[64px] inline-flex items-center justify-center rounded-2xl bg-surface border border-line px-5 text-lg font-600 text-fg active:scale-[0.97] transition"
                >
                  {s.name} ↗
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <section className="rounded-3xl bg-surface border border-line shadow-tile p-8 flex flex-col min-h-0">
        {shownWeek ? (
          <>
            <h2 className="font-title text-3xl text-fg">
              {data.label} · Week {shownWeek.week}
            </h2>
            <p className="text-xl text-muted">
              {shownWeek.month} {shownWeek.dates} · {data.grade}
            </p>
            <ScrollPanel className="flex-1 mt-6">
              <div className="space-y-6">
                {shownWeek.subjects.map((s) => (
                  <div key={s.name}>
                    <p className="text-base font-700 uppercase tracking-[0.18em] text-accent mb-2">{s.name}</p>
                    <ul className="space-y-1">
                      {s.lines.map((ln, i) => (
                        <li key={i} className="text-xl text-fg leading-snug">
                          {ln.replace(/^[\s ]+/, "")}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </ScrollPanel>
          </>
        ) : (
          <>
            <h2 className="font-title text-3xl text-fg">No upcoming weeks</h2>
            <p className="text-xl text-muted mt-3 leading-relaxed">
              The syllabus we have for {data.label} {lastEndLabel ? `ends on ${lastEndLabel}` : "is empty"}. The next
              term&apos;s weeks appear here once the school&apos;s new syllabus PDF is added.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
