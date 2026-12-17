"use client";

import { useState } from "react";
import { BREAD_GUIDE } from "../lib/plan";
import { BREAD_GUIDE_UR } from "../lib/plan_ur";
import { useLang, t } from "../lib/i18n";

export default function BreadGuide({ defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const { lang } = useLang();
  const ur = lang === "ur";
  const guide = ur ? BREAD_GUIDE_UR : BREAD_GUIDE;

  return (
    <section className="bg-surface rounded-3xl shadow-tile overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between p-5 text-left"
      >
        <span className="flex items-center gap-3">
          <span dir={ur ? "rtl" : undefined}>
            <span className={`block text-2xl text-fg leading-tight ${ur ? "font-urdu" : "font-title"}`}>
              {t("breadTitle", lang)}
            </span>
            <span className={`block text-lg text-muted ${ur ? "font-urdu" : "font-600"}`}>
              {t("breadSub", lang)}
            </span>
          </span>
        </span>
        <svg
          width="22" height="22" viewBox="0 0 24 24" fill="none"
          className={`shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="px-5 pb-6 pop-in" dir={ur ? "rtl" : undefined}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-good/10 border border-good/25 p-4">
              <h3 className={`text-lg text-good mb-2.5 flex items-center gap-1.5 ${ur ? "font-urdu" : "font-800"}`}>
                <span aria-hidden="true">✓</span> {t("chooseThese", lang)}
              </h3>
              <ul className="space-y-2">
                {guide.choose.map((item, i) => (
                  <li key={i} className={`text-lg text-fg/80 flex gap-2 ${ur ? "font-urdu leading-loose" : "leading-snug"}`}>
                    <span className="text-good shrink-0" aria-hidden="true">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-accent/10 border border-accent/25 p-4">
              <h3 className={`text-lg text-accent mb-2.5 flex items-center gap-1.5 ${ur ? "font-urdu" : "font-800"}`}>
                <span aria-hidden="true">✕</span> {t("skipLimit", lang)}
              </h3>
              <ul className="space-y-2">
                {guide.skip.map((item, i) => (
                  <li key={i} className={`text-lg text-fg/80 flex gap-2 ${ur ? "font-urdu leading-loose" : "leading-snug"}`}>
                    <span className="text-accent shrink-0" aria-hidden="true">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className={`text-lg text-fg/80 mt-4 bg-raised rounded-2xl p-4 border border-line ${ur ? "font-urdu leading-loose" : "leading-snug"}`}>
{guide.note}
          </p>
        </div>
      )}
    </section>
  );
}
