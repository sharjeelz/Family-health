"use client";

import { useState, useEffect } from "react";
import { STUDY, CHILDREN } from "../lib/plan";
import Avatar from "./Avatar";
import SchoolEvents from "./SchoolEvents";
import SchoolCalendarTable from "./SchoolCalendarTable";
import Syllabus from "./Syllabus";
import Memories from "./Memories";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Back at Pakistan International School after a term at Al Ijadah, so the
// timetable, calendar and syllabus are all PISR's again.
//
// The school's lockup beside the Tomorrow heading. Null until we have PISR's;
// nothing is shown rather than an empty space.
const SCHOOL_LOGO = null;
const SCHOOL_NAME = "Pakistan International School, Riyadh";

// School → Tomorrow: which books each child packs for the next school day.
function TomorrowView() {
  const [today, setToday] = useState(null);
  useEffect(() => {
    setToday(new Date().getDay());
  }, []);

  // The next school day (starting tomorrow) that actually has subjects, so the
  // weekend never shows an empty list — after Thursday it jumps to Sunday.
  let target = null;
  if (today !== null) {
    for (let i = 1; i <= 7; i++) {
      const d = (today + i) % 7;
      const p = STUDY[d] || {};
      if (CHILDREN.some((c) => (p[c.id] || []).length > 0)) {
        target = d;
        break;
      }
    }
  }

  if (today === null) return null;

  if (target === null) {
    return (
      <div className="rounded-3xl bg-surface border border-line p-8">
        <p className="text-2xl font-700 text-fg">Study plan not set up yet</p>
        <p className="text-xl text-muted mt-2">
          Add each child&apos;s subjects per day in lib/plan.js and this will show which books to pack.
        </p>
      </div>
    );
  }

  const plan = STUDY[target] || {};
  const isTomorrow = target === (today + 1) % 7;

  return (
    <div className="h-full flex flex-col gap-5">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 className="font-title text-4xl text-fg">
            {isTomorrow ? "Books for tomorrow" : `Books for ${DAYS[target]}`}
          </h2>
          <p className="text-xl text-muted mt-1">Pack these the night before so mornings are calm.</p>
        </div>
        {SCHOOL_LOGO && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={SCHOOL_LOGO} alt={SCHOOL_NAME} className="h-16 w-auto object-contain" />
        )}
      </div>

      <div className="grid grid-cols-2 gap-5 flex-1 min-h-0">
        {CHILDREN.map((child) => {
          const subjects = plan[child.id] || [];
          return (
            <section key={child.id} className="rounded-3xl bg-surface border border-line shadow-tile p-8 flex flex-col min-h-0">
              <div className="flex items-center gap-4">
                <Avatar photo={child.photo} pos={child.pos} size={72} alt={child.name} />
                <div className="min-w-0">
                  <p className="font-title text-3xl text-fg">{child.name}</p>
                  <p className="text-base text-muted truncate">{child.school}</p>
                </div>
              </div>
              {subjects.length === 0 ? (
                <p className="text-xl text-muted mt-6">No books needed — enjoy!</p>
              ) : (
                <div className="flex flex-wrap gap-3 mt-6 content-start">
                  {subjects.map((s, i) => (
                    <span key={i} className="rounded-2xl bg-raised px-5 py-3 text-2xl font-600 text-fg">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <p className="text-base text-muted">
        Nursery activities are expanded from the school&apos;s codes — CT (Circle Time), EA (English
        Activity), IK (Islamic Knowledge), FT (Fun Time), UA (Urdu Activity), MA (Math Activity), A&amp;C
        (Art &amp; Craft).
      </p>
    </div>
  );
}

export default function StudyTab({ view = "tomorrow" }) {
  return (
    <div data-ui="converted" className="h-full">
      {view === "tomorrow" && <TomorrowView />}
      {view === "events" && (
        <div className="grid grid-cols-[1fr_1.3fr] gap-5 h-full">
          <SchoolEvents />
          <SchoolCalendarTable />
        </div>
      )}
      {view === "syllabus" && <Syllabus />}
      {view === "memories" && <Memories />}
    </div>
  );
}
