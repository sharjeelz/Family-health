"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { useSharedList } from "../lib/useSharedList";
import { buildStripCards, pinnedIndex, STRIP_INTERVAL_MS } from "../lib/homeStrip";
import { formatDate, daysAwayLabel as personAway } from "../lib/birthdays";
import { daysAwayLabel as occasionAway } from "../lib/hijriEvents";

// Which section the corner arrow opens, per card.
const OPENS = {
  ayah: ["deen"],
  reminders: ["reminders", "todo"],
  birthday: ["reminders", "coming"],
  occasion: ["reminders", "coming"],
  "ramadan-eve": ["deen", "ramadan"],
  qadr: ["deen", "ramadan"],
  fasting: ["deen", "ramadan"],
};


function to12h(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function Label({ children }) {
  return <p className="text-base font-700 uppercase tracking-[0.18em] text-muted">{children}</p>;
}

const FAST_WORD = { fasted: "fasting", half: "half fast", none: "not fasting" };

function CardBody({ card }) {
  if (card.kind === "ramadan-eve") {
    return (
      <div>
        <Label>Ramadan</Label>
        <p className="font-title text-5xl leading-tight text-fg">Ramadan starts tomorrow</p>
        <p className="text-2xl font-600 text-accent">In shā&apos; Allāh · the first Taraweeh is tonight</p>
      </div>
    );
  }
  if (card.kind === "qadr") {
    return (
      <div className="flex items-center gap-8 w-full">
        <div className="shrink-0">
          <Label>Night {card.night} of Ramadan</Label>
          <p className="font-title text-4xl leading-tight text-fg">Tonight may be Laylat al-Qadr</p>
        </div>
        <div className="flex-1 text-right" dir="rtl">
          <p className="font-quran text-4xl leading-[1.7] text-fg">اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي</p>
          <p className="font-urdu text-xl leading-[2] text-muted">اے اللہ! تو معاف کرنے والا ہے، معافی کو پسند کرتا ہے، پس مجھے معاف فرما۔</p>
        </div>
      </div>
    );
  }
  if (card.kind === "fasting") {
    return (
      <div className="w-full">
        <Label>Day {card.day} · who&apos;s fasting</Label>
        <div className="flex gap-6 mt-3">
          {card.people.map((p) => (
            <div key={p.id} className="flex items-center gap-3">
              <Avatar photo={p.photo} pos={p.pos} size={64} alt={p.name} />
              <div>
                <p className="text-xl font-600 text-fg">{p.name}</p>
                <p className={`text-base ${p.status === "fasted" ? "text-good" : p.status === "half" ? "text-accent" : "text-muted"}`}>
                  {p.status ? FAST_WORD[p.status] : "not marked"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (card.kind === "ayah") {
    const { arabic, urdu, ref } = card.ayah;
    return (
      <div className="flex items-center gap-8 w-full">
        <div className="shrink-0">
          <Label>Ayah of the day</Label>
          <p className="text-xl text-muted mt-2">{ref}</p>
        </div>
        <div className="flex-1 text-right" dir="rtl">
          <p className="font-quran text-5xl leading-[1.6] text-fg">{arabic}</p>
          <p className="font-urdu text-2xl leading-[2] text-muted">{urdu}</p>
        </div>
      </div>
    );
  }
  if (card.kind === "birthday") {
    const p = card.person;
    const what = p.occasion === "anniversary" ? "anniversary" : "birthday";
    const today = p.daysAway === 0;
    return (
      <div className="flex items-center gap-8">
        <Avatar photo={p.photo} pos={p.pos} size={112} alt={p.name} />
        <div>
          <Label>{today ? `Today` : `Next ${what}`}</Label>
          <p className="font-title text-5xl leading-tight text-fg">
            {today ? `Happy ${what}, ${p.name}!` : `${p.name}'s ${what}`}
          </p>
          <p className="text-2xl font-600 text-accent">
            {formatDate(p.date)} · {personAway(p.daysAway)}
          </p>
        </div>
      </div>
    );
  }
  if (card.kind === "reminders") {
    const shown = card.items.slice(0, 3);
    const more = card.items.length - shown.length;
    return (
      <div className="w-full">
        <Label>Today&apos;s reminders</Label>
        <ul className="mt-2 space-y-1">
          {shown.map((r) => (
            <li key={r.id ?? r.text} className="text-2xl text-fg flex gap-4">
              {r.time && <span className="w-32 shrink-0 font-600 text-accent">{to12h(r.time)}</span>}
              <span className="truncate">{r.text}</span>
            </li>
          ))}
        </ul>
        {more > 0 && <p className="text-xl text-muted mt-1">+{more} more</p>}
      </div>
    );
  }
  const o = card.occasion;
  return (
    <div>
      <Label>Coming up</Label>
      <p className="font-title text-5xl leading-tight text-fg">{o.name}</p>
      <p className="text-2xl font-600 text-accent">{occasionAway(o.daysAway)}</p>
    </div>
  );
}

// One large card that moves on every 15 seconds. Tap or swipe to move it
// yourself. A birthday or an Eid holds it for the day: it returns there 15
// seconds after you last touched it.
// `extra` are cards from outside the usual four (Ramadan's), put first.
export default function HomeStrip({ now, onOpen, extra = [] }) {
  const minuteKey = now ? `${now.toDateString()} ${now.getHours()}:${now.getMinutes()}` : null;
  const { items: reminders } = useSharedList("reminders");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const base = useMemo(() => (now ? buildStripCards({ now, reminders }) : []), [minuteKey, reminders]);
  const cards = useMemo(() => [...extra, ...base], [extra, base]);
  const pin = pinnedIndex(cards);
  const [offset, setOffset] = useState(0);
  const lastManual = useRef(0);
  const startX = useRef(null);
  const swiped = useRef(false);

  useEffect(() => {
    if (cards.length < 2) return;
    const t = setInterval(() => {
      if (Date.now() - lastManual.current < STRIP_INTERVAL_MS) return;
      setOffset((n) => (pin !== -1 ? 0 : n + 1));
    }, STRIP_INTERVAL_MS);
    return () => clearInterval(t);
  }, [pin, cards.length]);

  if (!cards.length) return <div className="flex-1 min-h-0" />;

  const step = (d) => {
    lastManual.current = Date.now();
    setOffset((n) => n + d + cards.length);
  };
  const index = ((pin !== -1 ? pin : 0) + offset) % cards.length;
  const card = cards[index];
  const opens = OPENS[card.kind];

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Next card"
      onPointerDown={(e) => {
        startX.current = e.clientX;
        swiped.current = false;
      }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 60) {
          swiped.current = true;
          step(dx < 0 ? 1 : -1);
        }
      }}
      onClick={() => {
        if (swiped.current) {
          swiped.current = false;
          return;
        }
        step(1);
      }}
      className="relative flex-1 min-h-0 rounded-3xl bg-surface border border-line shadow-tile px-8 py-6 flex items-center overflow-hidden select-none cursor-pointer"
    >
      <div key={`${card.kind}-${index}`} className="pop-in w-full pr-20">
        <CardBody card={card} />
      </div>

      {opens && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpen(...opens);
          }}
          aria-label="Open"
          className="absolute top-4 right-4 w-16 h-16 rounded-2xl bg-raised text-fg flex items-center justify-center active:scale-[0.97] transition"
        >
          <Icon name="arrow" className="w-7 h-7" />
        </button>
      )}

      {cards.length > 1 && (
        <div className="absolute right-6 bottom-5 flex gap-2" aria-hidden="true">
          {cards.map((c, i) => (
            <i key={c.kind} className={`block w-2.5 h-2.5 rounded-full ${i === index ? "bg-fg" : "bg-line"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
