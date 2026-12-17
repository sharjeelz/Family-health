"use client";

import { useEffect, useRef } from "react";
import { idleTick, shouldHoldHome } from "./idle";

// Calls goHome() after two untouched minutes away from Home, unless a call,
// SOS, Azaan or playing audio is holding the screen.
export function useIdleReturn({ onHome, goHome }) {
  const lastTouch = useRef(Date.now());
  const onHomeRef = useRef(onHome);
  const goHomeRef = useRef(goHome);
  onHomeRef.current = onHome;
  goHomeRef.current = goHome;

  useEffect(() => {
    const touch = () => {
      lastTouch.current = Date.now();
    };
    const evts = ["pointerdown", "keydown", "wheel", "touchstart"];
    evts.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const t = setInterval(() => {
      const r = idleTick({
        now: Date.now(),
        lastTouch: lastTouch.current,
        held: shouldHoldHome(document),
        onHome: onHomeRef.current,
      });
      lastTouch.current = r.lastTouch;
      if (r.goHome) goHomeRef.current();
    }, 5000);
    return () => {
      clearInterval(t);
      evts.forEach((e) => window.removeEventListener(e, touch));
    };
  }, []);
}
