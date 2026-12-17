import "./globals.css";
import { Fraunces, Inter, Oswald, Noto_Naskh_Arabic, Noto_Nastaliq_Urdu, Amiri_Quran } from "next/font/google";
import RegisterSW from "../components/RegisterSW";

// Self-hosted via next/font: fonts are downloaded at build time and served
// from our own origin (no request to Google), so they load instantly and work
// offline. The CSS variables match what globals.css / tailwind.config.js use.
const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const inter = Inter({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500", "600", "700", "800"],
  variable: "--font-body",
  display: "swap",
});
// The split-flap clock's digits: tall and narrow, like a real flip clock.
const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-flip",
  display: "swap",
});
// Arabic (Naskh) for Quran verses, Urdu (Nastaliq) for the Urdu translation.
const naskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  display: "swap",
});
// Amiri Quran is cut specifically for Quranic text — it carries the full set of
// vocalisation marks and positions them properly, which plain Naskh does not.
const amiriQuran = Amiri_Quran({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-quran",
  display: "swap",
});
const nastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-urdu",
  display: "swap",
});

export const metadata = {
  title: "Family Health Tracker",
  description: "Check off meals, log water, and build healthy habits together.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Family",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#FBF8F3",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      // ThemeClock changes this after load; the server always renders day.
      data-theme="day"
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} ${oswald.variable} ${naskh.variable} ${amiriQuran.variable} ${nastaliq.variable}`}
    >
      <body>
        <RegisterSW />
        {children}
      </body>
    </html>
  );
}
