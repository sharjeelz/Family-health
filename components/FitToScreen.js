"use client";

import { useEffect } from "react";
import { nextZoom } from "../lib/fit";

// The layout is designed for a 1280×800 landscape screen. Tablets report other
// sizes (the XP-Pen on the fridge is a 3:2 screen, shorter than 16:10), and at
// the design size the bottom of Home and the lists fell off the screen while
// the text looked oversized. This scales the whole page so the design fits:
// whichever of width or height is tighter decides, and the flexible parts of
// the layout take up any room left over in the other direction.
//
// The on-screen keyboard is the exception: it shortens the page too, and
// refitting to the space above it made everything tiny while typing. While a
// field has the focus the zoom stays put (see lib/fit.js).
const isEditing = () => {
  const el = document.activeElement;
  return Boolean(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)));
};

export default function FitToScreen() {
  useEffect(() => {
    const root = document.documentElement;
    let last = null;
    const apply = () => {
      // ?zoom=0.8 overrides, for checking a size by hand.
      const forced = Number(new URLSearchParams(window.location.search).get("zoom"));
      const width = window.innerWidth;
      const zoom = forced > 0 ? forced : nextZoom({ width, height: window.innerHeight, editing: isEditing(), last });
      last = { width, zoom };
      root.style.zoom = String(Math.round(zoom * 1000) / 1000);
    };
    // When typing ends the keyboard closes, and that resize refits the page.
    // Some keyboards close without one, so refit on losing focus as well.
    const onBlur = () => setTimeout(apply, 300);
    apply();
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    document.addEventListener("focusout", onBlur);
    return () => {
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
      document.removeEventListener("focusout", onBlur);
      root.style.zoom = "";
    };
  }, []);
  return null;
}
