"use client";

import { useEffect } from "react";

// The layout is designed for a 1280×800 landscape screen. Tablets report other
// sizes (the XP-Pen on the fridge is a 3:2 screen, shorter than 16:10), and at
// the design size the bottom of Home and the lists fell off the screen while
// the text looked oversized. This scales the whole page so the design fits:
// whichever of width or height is tighter decides, and the flexible parts of
// the layout take up any room left over in the other direction.
const DESIGN_W = 1280;
const DESIGN_H = 800;
const MAX_ZOOM = 1.5;

export function fitZoom(width, height) {
  if (!width || !height) return 1;
  return Math.min(MAX_ZOOM, width / DESIGN_W, height / DESIGN_H);
}

export default function FitToScreen() {
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      // ?zoom=0.8 overrides, for checking a size by hand.
      const forced = Number(new URLSearchParams(window.location.search).get("zoom"));
      const z = forced > 0 ? forced : fitZoom(window.innerWidth, window.innerHeight);
      root.style.zoom = String(Math.round(z * 1000) / 1000);
    };
    apply();
    window.addEventListener("resize", apply);
    window.addEventListener("orientationchange", apply);
    return () => {
      window.removeEventListener("resize", apply);
      window.removeEventListener("orientationchange", apply);
      root.style.zoom = "";
    };
  }, []);
  return null;
}
