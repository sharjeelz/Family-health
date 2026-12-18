"use client";

import { useEffect, useState } from "react";
import Avatar from "./Avatar";
import ScrollPanel from "./ScrollPanel";
import { HOUSEHOLD } from "../lib/household";
import { useRamadan, useRamadanData } from "../lib/useRamadan";

const CHOICES = [
  ["fasted", "Fasted"],
  ["half", "Half"],
  ["none", "Not today"],
];

const DUAS = [
  {
    title: "At iftar",
    arabic: "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
    urdu: "پیاس چلی گئی، رگیں تر ہو گئیں، اور اجر ثابت ہو گیا اگر اللہ نے چاہا۔",
    ref: "أبو داود ٢٣٥٧",
  },
  {
    title: "Breaking the fast",
    arabic: "اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ",
    urdu: "اے اللہ! میں نے تیرے لیے روزہ رکھا اور تیرے ہی رزق پر افطار کیا۔",
    ref: "أبو داود ٢٣٥٨",
  },
  {
    title: "Laylat al-Qadr",
    arabic: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    urdu: "اے اللہ! تو معاف کرنے والا ہے، معافی کو پسند کرتا ہے، پس مجھے معاف فرما۔",
    ref: "الترمذي ٣٥١٣",
  },
];

function Label({ children }) {
  return <p className="text-base font-700 uppercase tracking-[0.18em] text-muted">{children}</p>;
}

// Faith → Ramadan: who fasted (marked a day at a time, with the month as dots),
// the family's juz count, the last ten nights and the Ramadan duas.
export default function RamadanView() {
  const { info } = useRamadan();
  const { fasts, quran, error, setFast, addJuz } = useRamadanData(info.active ? info.year : null);
  const today = info.fastDay || info.day || 1;
  const [day, setDay] = useState(null);
  useEffect(() => setDay(today), [today]);
  const marking = day || today;
  const monthDays = info.monthDays || 30;

  if (!info.active) {
    return <p className="text-2xl text-muted pt-8">Ramadan mode is not on.</p>;
  }

  const statusOf = (d, person) => fasts.find((f) => f.day === d && f.person === person)?.status || null;
  const total = (person) => fasts.filter((f) => f.person === person && f.status === "fasted").length;
  const familyJuz = HOUSEHOLD.reduce((n, p) => n + (quran[p.id] || 0), 0);
  const dayOfMonth = info.fastDay || Math.max(0, info.day - 1);

  return (
    <div className="grid grid-cols-[1.35fr_1fr] gap-5 h-full">
      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
        <div className="flex items-center gap-4 mb-4">
          <h2 className="font-title text-3xl text-fg">Fasting</h2>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setDay(Math.max(1, marking - 1))}
              disabled={marking <= 1}
              aria-label="Earlier day"
              className="w-16 h-16 rounded-2xl bg-raised text-fg text-2xl font-700 disabled:opacity-30 active:scale-[0.97] transition"
            >
              ‹
            </button>
            <span className="min-w-[140px] text-center text-xl font-600 text-fg">
              Day {marking}
              {marking === info.fastDay ? " · today" : ""}
            </span>
            <button
              onClick={() => setDay(Math.min(today, marking + 1))}
              disabled={marking >= today}
              aria-label="Later day"
              className="w-16 h-16 rounded-2xl bg-raised text-fg text-2xl font-700 disabled:opacity-30 active:scale-[0.97] transition"
            >
              ›
            </button>
          </div>
        </div>
        {error && <p className="text-base text-danger mb-2">Couldn&apos;t save — {error}</p>}
        <ScrollPanel className="flex-1">
          <ul className="space-y-3">
            {HOUSEHOLD.map((p) => {
              const s = statusOf(marking, p.id);
              return (
                <li key={p.id} className="rounded-2xl bg-raised px-4 py-3">
                  <div className="flex items-center gap-4">
                    <Avatar photo={p.photo} pos={p.pos} size={56} alt={p.name} />
                    <div className="min-w-0 w-28">
                      <p className="text-xl font-600 text-fg">{p.name}</p>
                      <p className="text-base text-muted">{total(p.id) === 1 ? "1 fast" : `${total(p.id)} fasts`}</p>
                    </div>
                    <div className="ml-auto flex gap-2">
                      {CHOICES.map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setFast(marking, p.id, s === v ? null : v)}
                          aria-pressed={s === v}
                          className={`h-16 min-w-[88px] px-4 rounded-2xl text-lg font-600 transition active:scale-[0.97] ${
                            s === v
                              ? v === "fasted"
                                ? "bg-good text-on-inverse"
                                : v === "half"
                                  ? "bg-accent text-on-inverse"
                                  : "bg-inverse text-on-inverse"
                              : "bg-surface text-muted border border-line"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* The month at a glance: one dot a day. */}
                  <div className="flex gap-1 mt-3 pl-[72px]" aria-hidden="true">
                    {Array.from({ length: monthDays }, (_, i) => {
                      const st = statusOf(i + 1, p.id);
                      return (
                        <i
                          key={i}
                          className={`block flex-1 h-2.5 rounded-full ${
                            st === "fasted" ? "bg-good" : st === "half" ? "bg-accent" : st === "none" ? "bg-muted/40" : i + 1 <= dayOfMonth ? "bg-line" : "bg-line/40"
                          } ${i + 1 === marking ? "ring-2 ring-fg/40" : ""}`}
                        />
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </ScrollPanel>
      </section>

      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
        <ScrollPanel className="flex-1">
          <div className="flex items-baseline justify-between">
            <h2 className="font-title text-3xl text-fg">Quran khatm</h2>
            <span className="text-lg text-muted">Family: {familyJuz} juz</span>
          </div>
          <ul className="mt-3 space-y-2">
            {HOUSEHOLD.map((p) => {
              const n = quran[p.id] || 0;
              const onTrack = n >= dayOfMonth;
              return (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="w-28 text-xl text-fg">{p.name}</span>
                  <button
                    onClick={() => addJuz(p.id, -1)}
                    disabled={n <= 0}
                    aria-label={`One juz fewer for ${p.name}`}
                    className="w-16 h-16 rounded-2xl bg-raised text-fg text-2xl font-700 disabled:opacity-30 active:scale-[0.97] transition"
                  >
                    −
                  </button>
                  <span className="w-20 text-center">
                    <b className="block text-2xl text-fg">{n}</b>
                    <span className={`block text-base ${onTrack ? "text-good" : "text-muted"}`}>{onTrack ? "on track" : "of 30"}</span>
                  </span>
                  <button
                    onClick={() => addJuz(p.id, 1)}
                    disabled={n >= 30}
                    aria-label={`One more juz for ${p.name}`}
                    className="w-16 h-16 rounded-2xl bg-inverse text-on-inverse text-2xl font-700 disabled:opacity-30 active:scale-[0.97] transition"
                  >
                    +
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-8">
            <Label>The last ten nights</Label>
            <div className="flex flex-wrap gap-2 mt-3">
              {Array.from({ length: monthDays - 20 }, (_, i) => {
                const night = 21 + i;
                const tonight = info.oddNight && info.day === night;
                const odd = night % 2 === 1;
                return (
                  <span
                    key={night}
                    className={`rounded-xl px-3 py-2 text-lg font-600 ${
                      tonight ? "bg-accent text-on-inverse" : odd ? "bg-accent/15 text-accent" : "bg-raised text-muted"
                    }`}
                  >
                    {night}
                  </span>
                );
              })}
            </div>
            <p className="text-base text-muted mt-2">Odd nights may be Laylat al-Qadr.</p>
          </div>

          <div className="mt-8 space-y-6">
            {DUAS.map((d) => (
              <div key={d.title}>
                <Label>{d.title}</Label>
                <p dir="rtl" lang="ar" className="font-quran text-3xl leading-[2] text-fg mt-2">
                  {d.arabic}
                </p>
                <p dir="rtl" lang="ur" className="font-urdu text-xl leading-[2.1] text-muted">
                  {d.urdu}
                </p>
                <p dir="rtl" className="font-arabic text-base text-accent">
                  {d.ref}
                </p>
              </div>
            ))}
          </div>
        </ScrollPanel>
      </section>
    </div>
  );
}
