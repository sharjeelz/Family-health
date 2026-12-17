"use client";

// How an alert appears: a banner across the top that stays until someone taps
// it. It never covers the dock.
export default function Banner({ label, lines, onDismiss, lineClassName = "" }) {
  return (
    <div className="fixed top-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none">
      <button
        onClick={onDismiss}
        data-ui="converted"
        className="pointer-events-auto pop-in w-full max-w-xl min-h-[64px] flex flex-col items-start gap-1 rounded-2xl bg-inverse text-on-inverse shadow-tile px-6 py-4 text-left active:scale-[0.98] transition"
      >
        <span className="text-base font-700 uppercase tracking-wider opacity-70">{label}</span>
        {lines.map((line, i) => (
          <span key={i} className={`text-2xl font-700 leading-snug ${lineClassName}`}>
            {line}
          </span>
        ))}
        <span className="text-base opacity-70">Tap to dismiss</span>
      </button>
    </div>
  );
}
