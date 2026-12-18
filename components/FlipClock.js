"use client";

import { useEffect, useRef, useState } from "react";
import { clockDigits } from "../lib/clock";

// One split-flap tile. While `value` differs from the digit it last settled on,
// the static halves show new-on-top and old-on-bottom and two folds animate
// between them (styles in globals.css). After 600ms it settles.
function FlipTile({ value }) {
  const settled = useRef(value);
  const [, rerender] = useState(0);
  const from = settled.current;
  const flipping = from !== value;

  useEffect(() => {
    if (!flipping) return;
    const t = setTimeout(() => {
      settled.current = value;
      rerender((n) => n + 1);
    }, 600);
    return () => clearTimeout(t);
  }, [value, flipping]);

  return (
    <div className="flip-tile w-[120px] h-[176px] font-flip text-[150px] leading-none">
      <div className="flip-half flip-top"><span>{value}</span></div>
      <div className="flip-half flip-bottom"><span>{flipping ? from : value}</span></div>
      {flipping && (
        <>
          <div key={`fall-${from}-${value}`} className="flip-half flip-top flip-fold"><span>{from}</span></div>
          <div key={`land-${from}-${value}`} className="flip-half flip-bottom flip-fold"><span>{value}</span></div>
        </>
      )}
    </div>
  );
}

export default function FlipClock({ date }) {
  const { hour, minute, ampm } = clockDigits(date);
  // Worked out once: recomputing it on each minute's redraw would shift the
  // running animation and make the dots skip a beat.
  const blinkDelay = useRef(`-${Date.now() % 1000}ms`).current;
  return (
    <div className="flex items-center gap-3" role="timer" aria-label={`${hour.join("")}:${minute.join("")} ${ampm}`}>
      {/* Keyed on the digit count so 9→10 and 12→1 start fresh tiles. */}
      <div className="flex gap-2" aria-hidden="true">
        {hour.map((d, i) => <FlipTile key={`h${hour.length}-${i}`} value={d} />)}
      </div>
      {/* Blinks once a second; the negative delay starts it in step with the
          real second rather than whenever the page happened to load. */}
      <div
        className="colon-blink flex flex-col gap-7 px-1"
        style={{ animationDelay: blinkDelay }}
        aria-hidden="true"
      >
        <i className="block w-4 h-4 rounded-full bg-accent" />
        <i className="block w-4 h-4 rounded-full bg-accent" />
      </div>
      <div className="flex gap-2" aria-hidden="true">
        {minute.map((d, i) => <FlipTile key={`m${i}`} value={d} />)}
      </div>
      <span className="self-end mb-2 ml-2 text-3xl font-700 tracking-wider text-muted" aria-hidden="true">
        {ampm}
      </span>
    </div>
  );
}
