"use client";

import { useState, useEffect } from "react";
import HomeScreen from "../components/HomeScreen";
import HealthTab from "../components/HealthTab";
import NamazTab from "../components/NamazTab";
import RemindersTab from "../components/RemindersTab";
import StudyTab from "../components/StudyTab";
import KitchenTab from "../components/KitchenTab";
import CamerasTab from "../components/CamerasTab";
import ChoresTab from "../components/ChoresTab";
import AzaanManager from "../components/AzaanManager";
import KeepAwake from "../components/KeepAwake";
import CallScreen from "../components/CallScreen";
import WaterReminder from "../components/WaterReminder";
import ReminderWatcher from "../components/ReminderWatcher";
import GateAlert from "../components/GateAlert";
import Dock, { SECTIONS } from "../components/Dock";
import SectionHeader from "../components/SectionHeader";
import ThemeClock from "../components/ThemeClock";
import FitToScreen from "../components/FitToScreen";
import { WeatherProvider } from "../components/WeatherProvider";
import { QuranPlayerProvider } from "../components/QuranPlayer";
import { LanguageProvider } from "../lib/i18n";
import { useIdleReturn } from "../lib/useIdleReturn";
import { migrateLegacyLists } from "../lib/useSharedList";
import { useRamadan } from "../lib/useRamadan";
import RamadanWatcher from "../components/RamadanWatcher";

// One layout for the fridge tablet and a phone alike: a header, the section,
// and the dock. The document never scrolls; only the section pane can.
export default function Home() {
  const [tab, setTab] = useState("home");
  // Bumped on every dock tap. The panel is keyed on it, so tapping a section —
  // including the one already open — remounts it and it refetches.
  const [navCount, setNavCount] = useState(0);
  // `view` opens a particular view of the section, e.g. Reminders → Coming up
  // from the birthday card on Home.
  const openTab = (id, view) => {
    setTab(id);
    setNavCount((n) => n + 1);
    if (view) setViews((v) => ({ ...v, [id]: view }));
  };
  const [today, setToday] = useState(null);
  // The open view of each section that has views, remembered while you move
  // between sections.
  const [views, setViews] = useState({});

  useEffect(() => {
    setToday(new Date());
    // The grocery list and reminders moved from this tablet to the server.
    migrateLegacyLists();
  }, []);

  useIdleReturn({ onHome: tab === "home", goHome: () => openTab("home") });

  // Start each section from the top instead of keeping the last one's scroll.
  useEffect(() => {
    document.getElementById("tab-pane")?.scrollTo(0, 0);
  }, [tab, navCount]);

  const section = SECTIONS.find((s) => s.id === tab);
  // Some views only exist part of the year (Faith → Ramadan).
  const ramadan = useRamadan();
  const sectionViews = section?.views?.filter((v) => !v.ramadanOnly || ramadan.info.active);
  const view = sectionViews?.some((v) => v.id === views[tab]) ? views[tab] : sectionViews?.[0]?.id;

  return (
    <WeatherProvider>
      <LanguageProvider>
        {/* Faith shows playback on its own tiles, so the floating bar would
            only repeat it there. */}
        <QuranPlayerProvider showNowPlaying={tab !== "deen"}>
          <ThemeClock />
          <FitToScreen />
          <KeepAwake />
          <AzaanManager />

          <main className="h-full flex flex-col overflow-hidden">
            {section?.title && (
              <SectionHeader
                title={section.title}
                views={sectionViews}
                view={view}
                onView={(id) => setViews((v) => ({ ...v, [tab]: id }))}
              />
            )}
            <div id="tab-pane" className="flex-1 min-h-0 overflow-y-auto">
              <div
                key={`${tab}-${navCount}`}
                className={tab === "home" ? "h-full" : "h-full max-w-6xl mx-auto px-8 pb-6"}
              >
                {tab === "home" && <HomeScreen onOpen={openTab} />}
                {tab === "health" && today && <HealthTab today={today} />}
                {tab === "deen" && <NamazTab view={view} />}
                {tab === "study" && <StudyTab view={view} />}
                {tab === "chores" && <ChoresTab />}
                {tab === "kitchen" && <KitchenTab view={view} />}
                {tab === "cameras" && <CamerasTab />}
                {tab === "reminders" && <RemindersTab view={view} />}
              </div>
            </div>
            <Dock current={tab} onOpen={openTab} />
          </main>

          <CallScreen />
          <WaterReminder />
          <ReminderWatcher />
          <GateAlert onOpen={openTab} />
          <RamadanWatcher ramadan={ramadan} />
        </QuranPlayerProvider>
      </LanguageProvider>
    </WeatherProvider>
  );
}
