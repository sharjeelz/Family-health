// For the few lists that genuinely outgrow the screen (the calendar, the
// syllabus, the photographs). Only this panel scrolls, never the page.
export default function ScrollPanel({ children, className = "" }) {
  return (
    <div className={`min-h-0 overflow-y-auto overscroll-contain pb-12 fade-bottom ${className}`}>
      {children}
    </div>
  );
}
