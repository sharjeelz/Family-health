/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      // Wall-mounted tablet in landscape (Lenovo Tab M10 and friends).
      // Keyed on orientation, not width: a 2000x1200 M10 at 2x density
      // reports only ~1000 CSS px, which would fall short of `lg`.
      screens: {
        wall: { raw: "(min-width: 900px) and (orientation: landscape)" },
        wallwide: { raw: "(min-width: 1200px) and (orientation: landscape)" },
      },
      colors: {
        // Semantic tokens, defined per theme in app/globals.css. New and
        // converted components use only these.
        bg: "rgb(var(--c-bg) / <alpha-value>)",
        fg: "rgb(var(--c-fg) / <alpha-value>)",
        muted: "rgb(var(--c-muted) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        inverse: "rgb(var(--c-inverse) / <alpha-value>)",
        "on-inverse": "rgb(var(--c-on-inverse) / <alpha-value>)",
        good: "rgb(var(--c-good) / <alpha-value>)",
        danger: "rgb(var(--c-danger) / <alpha-value>)",
        surface: "var(--c-surface)",
        raised: "var(--c-raised)",
        line: "var(--c-line)",
        // The old palette. Every visible screen now uses the tokens above; this
        // stays only for the hidden Health and Chores tabs and the AC cards,
        // which are not shown. Convert them before bringing them back.
        sand: {
          50: "#FBF8F3",
          100: "#F5EFE4",
          200: "#EADFC9",
        },
        clay: {
          400: "#D98C5F",
          500: "#C56B3C",
          600: "#A9552C",
        },
        sage: {
          400: "#7BA383",
          500: "#5A8465",
          600: "#456B4F",
        },
        ink: {
          700: "#3D3428",
          800: "#2C2419",
          900: "#1E1810",
        },
        date: {
          500: "#8C5A3C",
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        flip: ["var(--font-flip)", "var(--font-body)", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        arabic: ["var(--font-arabic)", "Georgia", "serif"],
        quran: ["var(--font-quran)", "var(--font-arabic)", "Georgia", "serif"],
        urdu: ["var(--font-urdu)", "var(--font-arabic)", "serif"],
      },
      boxShadow: {
        soft: "0 2px 12px rgba(60, 52, 40, 0.06)",
        card: "0 4px 20px rgba(60, 52, 40, 0.08)",
        tile: "var(--shadow-card)",
      },
    },
  },
  plugins: [],
};
