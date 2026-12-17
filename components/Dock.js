"use client";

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
    views: [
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
  { id: "reminders", label: "Reminders", icon: "bell", title: "Reminders" },
];

// The menu along the bottom of every screen, with SOS always last.
export default function Dock({ current, onOpen }) {
  return (
    <nav aria-label="Sections" data-ui="converted" className="shrink-0 h-[104px] flex gap-3 px-4 pb-4 pt-2">
      {SECTIONS.map((s) => {
        const active = s.id === current;
        return (
          <button
            key={s.id}
            onClick={() => onOpen(s.id)}
            aria-current={active ? "page" : undefined}
            className={`flex-1 min-w-0 rounded-2xl flex flex-col items-center justify-center gap-1 transition active:scale-[0.97] ${
              active ? "bg-inverse text-on-inverse" : "bg-surface text-muted border border-line shadow-tile"
            }`}
          >
            <Icon name={s.icon} className="w-8 h-8" />
            <span className="text-base font-600 truncate max-w-full px-1">{s.label}</span>
          </button>
        );
      })}
      <SosButton className="w-32 shrink-0" />
    </nav>
  );
}
