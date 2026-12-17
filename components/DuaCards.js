"use client";

import { DUAS } from "../lib/duas";

// Faith → Duas: the going-out and coming-in duas side by side, large enough to
// read from across the kitchen. Arabic in the Quranic face and Urdu in
// Nastaliq, matching the ayah card.
//
// duas.js still carries transliteration and English for each entry; they are
// simply not shown.
export default function DuaCards() {
  return (
    <div className="grid grid-cols-2 gap-5 h-full">
      {DUAS.map((d) => (
        <section key={d.id} className="rounded-3xl bg-surface border border-line shadow-tile p-8 flex flex-col">
          <p className="text-base font-700 uppercase tracking-[0.18em] text-muted mb-4">{d.title}</p>
          <p dir="rtl" lang="ar" className="font-quran text-fg text-4xl leading-[2.2]">
            {d.arabic}
          </p>
          <p dir="rtl" lang="ur" className="font-urdu text-muted text-2xl mt-6 leading-[2.2]">
            {d.urdu}
          </p>
          <p dir="rtl" lang="ur" className="font-urdu text-accent text-base mt-auto pt-4">
            {d.ref}
          </p>
        </section>
      ))}
    </div>
  );
}
