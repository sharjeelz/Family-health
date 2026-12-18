// Checks the fridge layout against the redesign's rules, at the tablet's size,
// in both themes:
//   - the page itself never scrolls (a section pane may)
//   - in converted parts ([data-ui="converted"]), every tap target is at least
//     64×64 and no text is smaller than 16px
//   - converted files use colour tokens only, no palette names or raw hex
// Saves a screenshot per section and theme for a human to look at.
//
//   node scripts/check-ui.mjs            against https://localhost:3001
//   BASE_URL=http://localhost:3000 node scripts/check-ui.mjs
//
// Uses the installed Chrome, so no browser download is needed.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = process.env.BASE_URL || "https://localhost:3001";
const OUT = ".playwright-mcp/check-ui";

// Grows one section at a time as the redesign converts them.
const CONVERTED_FILES = [
  "components/Avatar.js",
  "components/BreadGuide.js",
  "components/GroceryTab.js",
  "components/HydrationGuide.js",
  "components/KitchenSearch.js",
  "components/KitchenTab.js",
  "components/MealTiming.js",
  "components/ShareList.js",
  "components/Banner.js",
  "components/ComingUp.js",
  "components/CamerasTab.js",
  "components/Memories.js",
  "components/SchoolCalendarTable.js",
  "components/SchoolEvents.js",
  "components/ScrollPanel.js",
  "components/StudyTab.js",
  "components/Syllabus.js",
  "components/Dock.js",
  "components/DuaCards.js",
  "components/NaatPlayer.js",
  "components/NamazTab.js",
  "components/QuranPlayer.js",
  "components/RamadanBand.js",
  "components/RamadanView.js",
  "components/RamadanWatcher.js",
  "components/RemindersTab.js",
  "components/SurahPlayer.js",
  "components/TrackTile.js",
  "components/FlipClock.js",
  "components/GateAlert.js",
  "components/HomeScreen.js",
  "components/HomeStrip.js",
  "components/Icon.js",
  "components/PrayerBand.js",
  "components/SectionHeader.js",
];

const SECTIONS = ["Home", "Faith", "School", "Kitchen", "Cams", "Reminders"];

const PALETTE =
  /\b(?:bg|text|border|from|to|via|ring|fill|stroke|shadow|outline|divide)-(?:white|black|sand|clay|sage|ink|date|red|green|blue|amber|emerald|rose|sky|slate|gray|stone|neutral)(?:-\d+)?\b|#[0-9a-fA-F]{3,8}\b/g;

const problems = [];

for (const file of CONVERTED_FILES) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(PALETTE)) problems.push(`${file}: palette colour "${m[0]}"`);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: true });

for (const theme of ["day", "night"]) {
  // Not "networkidle": the dashboard polls by design, and one slow outside
  // request (prayer times, weather) can keep it from ever looking idle.
  await page.goto(`${BASE}/?theme=${theme}`, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  for (const name of SECTIONS) {
    await page.locator('nav[aria-label="Sections"] button', { hasText: name }).click();
    await page.waitForTimeout(1200);
    // Sections with views get each view checked; the rest count as one view.
    const tabs = await page.locator('header [role="tab"]').allTextContents();
    for (const viewName of tabs.length ? tabs : [null]) {
      if (viewName) {
        await page.locator('header [role="tab"]', { hasText: viewName }).click();
        await page.waitForTimeout(600);
      }
      const where = viewName ? `${name} → ${viewName}` : name;
      const shot = viewName ? `${name}-${viewName}` : name;
      await checkView(theme, where, shot.toLowerCase());
    }
  }
}

async function checkView(theme, where, shot) {
  {
    const found = await page.evaluate(() => {
      const out = [];
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
      };
      const se = document.scrollingElement;
      if (se.scrollHeight > innerHeight + 1) out.push(`page scrolls (${se.scrollHeight}px > ${innerHeight}px)`);
      for (const region of document.querySelectorAll('[data-ui="converted"]')) {
        const sel = "button, a, [role=button], input, select, textarea";
        const targets = [...(region.matches(sel) ? [region] : []), ...region.querySelectorAll(sel)];
        for (const el of targets) {
          if (!visible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 64 || r.height < 64) {
            const label = el.getAttribute("aria-label") || el.textContent.trim().slice(0, 30);
            out.push(`tap target ${Math.round(r.width)}×${Math.round(r.height)}: "${label}"`);
          }
        }
        const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const el = node.parentElement;
          if (!node.textContent.trim() || !el || !visible(el) || el.closest(".sr-only")) continue;
          const size = parseFloat(getComputedStyle(el).fontSize);
          if (size < 16) out.push(`text ${size}px: "${node.textContent.trim().slice(0, 30)}"`);
        }
      }
      return out;
    });
    for (const p of found) problems.push(`${theme} / ${where}: ${p}`);
    await page.screenshot({ path: `${OUT}/${theme}-${shot}.png` });
  }
}

await browser.close();

if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(`All clear. Screenshots in ${OUT}/`);
