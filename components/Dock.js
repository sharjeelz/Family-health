"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon";
import SosButton from "./SosButton";

// Health and Chores are hidden for now; their panels stay wired up in
// app/page.js, so adding them back here brings them straight back.
export const SECTIONS = [
  { id: "home", label: "Home", icon: "home", title: null },
  {
    id: "deen",
    label: "Faith",
    icon: "moon",
    title: "Faith",
    // "Ramadan" only appears while Ramadan mode is on (see app/page.js).
    views: [
      { id: "ramadan", label: "Ramadan", ramadanOnly: true },
      { id: "prayers", label: "Prayers" },
      { id: "quran", label: "Quran" },
      { id: "naats", label: "Naats" },
      { id: "duas", label: "Duas" },
    ],
  },
  {
    id: "study",
    label: "School",
    icon: "book",
    title: "School",
    views: [
      { id: "tomorrow", label: "Tomorrow" },
      { id: "events", label: "Events" },
      { id: "syllabus", label: "Syllabus" },
      { id: "memories", label: "Memories" },
    ],
  },
  {
    id: "kitchen",
    label: "Kitchen",
    icon: "pot",
    title: "Kitchen",
    views: [
      { id: "recipes", label: "Recipes" },
      { id: "grocery", label: "Grocery" },
      { id: "guides", label: "Guides" },
    ],
  },
  { id: "cameras", label: "Cams", icon: "camera", title: "Cameras" },
  {
    id: "reminders",
    label: "Reminders",
    icon: "bell",
    title: "Reminders",
    views: [
      { id: "todo", label: "To do" },
      { id: "coming", label: "Coming up" },
    ],
  },
];

// The menu along the bottom of every screen, with SOS always last.
//
// The sections share one tray, and the dark "selected" pill slides from the
// old section to the new one rather than jumping, so a tap reads as moving
// somewhere. The pill is measured from the active button, so it follows the
// layout at any width.
export default function Dock({ current, onOpen }) {
  const trayRef = useRef(null);
  const buttonRefs = useRef({});
  const [pill, setPill] = useState(null); // { x, w } within the tray
  const [animate, setAnimate] = useState(false);
  // Bumped on every tap so the icon pops even when re-selecting.
  const [pops, setPops] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      const btn = buttonRefs.current[current];
      const tray = trayRef.current;
      if (!btn || !tray) return;
      setPill({ x: btn.offsetLeft, w: btn.offsetWidth });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [current]);

  // The first placement must not slide in from the left edge.
  useEffect(() => {
    if (!pill || animate) return;
    const t = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(t);
  }, [pill, animate]);

  return (
    <nav aria-label="Sections" data-ui="converted" className="shrink-0 h-[104px] flex gap-3 px-4 pb-4 pt-2">
      <div ref={trayRef} className="relative flex-1 min-w-0 flex gap-1.5 rounded-3xl bg-surface border border-line shadow-tile p-1.5">
        {pill && (
          <span
            aria-hidden="true"
            className={`dock-pill absolute top-1.5 bottom-1.5 left-0 rounded-2xl bg-inverse ${animate ? "dock-pill-moving" : ""}`}
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
        )}
        {SECTIONS.map((s) => {
          const active = s.id === current;
          return (
            <button
              key={s.id}
              ref={(el) => (buttonRefs.current[s.id] = el)}
              onClick={() => {
                setPops((n) => n + 1);
                onOpen(s.id);
              }}
              aria-current={active ? "page" : undefined}
              className={`relative z-10 flex-1 min-w-0 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors duration-300 active:scale-[0.96] ${
                active ? "text-on-inverse" : "text-muted"
              }`}
            >
              <span key={active ? `on-${pops}` : "off"} className={active ? "dock-pop" : ""}>
                <Icon name={s.icon} className="w-8 h-8" />
              </span>
              <span className="text-base font-600 truncate max-w-full px-1">{s.label}</span>
            </button>
          );
        })}
      </div>
      <SosButton className="w-32 shrink-0" />
    </nav>
  );
}
