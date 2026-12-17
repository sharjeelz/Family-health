// Line icons for the dock and controls, drawn on a 24px grid.
const PATHS = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  moon: "M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z",
  book: "M4 5h7v15H4zM13 5h7v15h-7z",
  pot: "M4 10h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM2 10h20M9 6V4M15 6V4",
  camera: "M3 8h13v9H3zM16 11l5-3v9l-5-3",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  "speaker-off": "M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  check: "M5 13l4 4L19 7",
  pencil: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  play: "M8 5l11 7-11 7z",
};

export default function Icon({ name, className = "w-6 h-6" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
