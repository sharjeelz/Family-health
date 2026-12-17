# Fridge UI redesign — design

**Date:** 2026-12-17
**Status:** implemented 2026-12-17 (all seven steps)

## Purpose

The dashboard lives on a ~10" tablet mounted on the fridge, in landscape
(about 1280×800 CSS px), running Fully Kiosk Browser. Today it reads and
behaves like a website squeezed onto a tablet. The family named four problems,
all of which this redesign has to fix:

1. **Hard to read across the room.** Text and numbers are website-sized.
2. **Too small to touch.** Tabs, buttons and list rows are fiddly, worst for
   the children.
3. **Looks dated and plain.**
4. **Too much scrolling.** Sections are long pages.

Success is a screen you can read from 2–3 m, operate with a child's finger,
and never have to scroll as a page.

## Decisions already made

| Question | Decision |
|---|---|
| Look | **Night calm** (dark, glowing, smart-display style) after sunset; **Warm daylight** (today's warm sand palette, done properly) during the day |
| Navigation | **Bottom dock**, always visible: Home, Faith, School, Kitchen, Cams, Reminders, SOS |
| Home | Clock, date, weather, next prayer + countdown are the must-haves; below them a **rotating strip** carries the rest |
| Hidden sections | Health and Chores stay hidden; their code stays in place |
| Build approach | **Foundation first, then one section at a time**, each checked on the tablet before the next |

Mockups agreed in the brainstorming session are kept in
`.superpowers/brainstorm/` (gitignored): `visual-style.html`,
`navigation.html`, `home-v2.html`, `split-flap.html` (option C).

## 1. Look and theme

### Day and night

- The theme follows the sun: **night from sunset (Maghrib) to sunrise**, day
  otherwise. `lib/useWeather.js` already fetches today's `sunrise` and
  `sunset` from Open-Meteo, so no new request or hook change is needed.
- If times are unavailable, fall back to 06:00 and 18:00.
- The switch is a 2–3 s cross-fade, never a flash.
- The current theme is a `data-theme="day|night"` attribute on `<html>`, set by
  one small client component (`ThemeClock`) that re-evaluates every minute.
- **Night stays switched off until every section is converted** (step 7 below).
  Until then `ThemeClock` always sets `day`. A `?theme=night` query parameter
  forces night so unconverted work can be previewed and screenshotted.

`AmbientBackground` (time-of-day tints on the light page) is replaced by this:
the two themes each carry their own background glow, and the per-hour tint
shifts go.

### Semantic colour tokens

Components stop naming palette colours (`bg-white`, `text-ink-800`,
`bg-sand-50`, raw hex). They use semantic tokens instead, defined once as CSS
variables per theme in `app/globals.css` and exposed to Tailwind as colours
with alpha support (`rgb(var(--c-x) / <alpha-value>)`):

| Token | Day | Night | Use |
|---|---|---|---|
| `bg` | `#fbf6ef` | `#0a0f15` | page |
| `surface` | `#ffffff` | white @ 5.5% | cards |
| `raised` | `#f6efe6` | white @ 9% | chips, inactive buttons, inset areas |
| `line` | `#eadfc9` | white @ 8% | borders, dividers |
| `fg` | `#2a211b` | `#eef2f5` | primary text (Tailwind: `text-fg`) |
| `muted` | `#8a7461` | `#8fa1b0` | secondary text |
| `accent` | `#c0602f` | `#7fd1c4` | countdowns, highlights, links |
| `inverse` / `on-inverse` | `#2a211b` / `#fbf6ef` | `#e9eef2` / `#0a0f15` | active dock button, selected chips |
| `good` | sage `#5a8465` | `#6fcf97` | done, success |
| `danger` | `#d9462b` | `#e5484d` | SOS, destructive actions |

`surface`, `raised` and `line` are translucent at night, so they cannot be an
RGB triple with a Tailwind alpha. Those three are defined as complete colours
(`var(--c-surface)`) and do not take `/opacity` modifiers; the rest use the
alpha helper.

The old palette names (`sand`, `clay`, `sage`, `ink`, `date`) stay in
`tailwind.config.js` until the last section is converted, then are removed so
nothing can regress to them.

### Type

Sized for a 10" landscape screen read from 2–3 m:

| Role | Size | Font |
|---|---|---|
| Home clock | tiles ~180 px tall | Split-flap tiles in both themes (see Home), Oswald 500 digits |
| Section title | 40 px | Day: Fraunces. Night: Inter 500 |
| Large numbers (countdowns, temperatures) | 48–80 px | as the clock |
| Body | **20 px minimum** | Inter |
| Labels, captions | **16 px minimum** | Inter, often uppercase + tracked |

Inter replaces Nunito as the body font (self-hosted with `next/font`, like the
others, so the tablet needs no internet for fonts). Fraunces stays. The Arabic,
Quran and Urdu fonts are unchanged.

### Touch

- Every tappable element is **at least 64×64 px**, with ≥12 px between
  neighbours.
- Instant press feedback (`active:scale-[0.97]` and a shade change) on
  everything tappable.
- Nothing depends on hover.
- No small "×" buttons. Destructive actions (delete a reminder, clear the
  grocery list) need a confirm step, so a child's stray tap cannot delete
  anything.

### Motion

200–300 ms, ease-out, and only in response to a touch, with two exceptions:
the Home strip's 15 s rotation and the clock's once-a-minute flip. `prefers-reduced-motion` turns transitions off.

## 2. Shell and navigation

### Screen structure

At 1280×800 every screen is three fixed bands, and **the document never
scrolls** (`html, body { height: 100%; overflow: hidden }` on the shell):

```
┌──────────────────────────────────────────────────────────────┐
│ Header ~88px  Section title   [View · View · View]   7:24 18°│
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ Content — the remaining ~600px. Views are designed to fit.   │
│ A list that can genuinely grow scrolls inside its own panel, │
│ with an edge fade so "there is more" is visible.             │
│                                                              │
├──────────────────────────────────────────────────────────────┤
│ Dock ~104px  Home  Faith  School  Kitchen  Cams  Rem.  [SOS] │
└──────────────────────────────────────────────────────────────┘
```

- **Header** (`SectionHeader`): title left; optional view switcher centre (big
  segmented buttons, ≥64 px tall); small clock + temperature right; a speaker
  icon appears only while audio is still locked (see below). Home has no
  header: the big clock is its header.
- **Dock** (`Dock`): six section buttons (icon + label) and SOS last, red.
  Active section is filled with `inverse`. SOS keeps today's one-second hold
  from `SosButton` and moves into the dock instead of floating.
- **One layout instead of two.** The `wall` side-rail layout and the separate
  phone layout in `app/page.js` collapse into one. On a phone the dock just
  gets narrower; the rail, `useWallLayout`, and the `Hero variant="rail"` path
  are removed.
- Tapping a dock button, including the current one, still remounts the section
  so it refetches (today's `navCount` behaviour).

### Back to Home when idle

After **2 minutes** without a touch, the app returns to Home. It does not while
a video call, SOS, or the Azaan takeover is showing, or while Quran or naat
audio is playing. `CamerasTab` already drops back to its grid when idle; that
stays, and the global timer covers the rest.

### Overlays

- **Full-screen takeovers** (Azaan, SOS flow, video call): kept, restyled with
  the tokens.
- **Alerts** (`WaterReminder`, `ReminderWatcher`): become a banner sliding down
  from the top. It stays until tapped and never covers the dock.
- **Audio unlock:** the first touch anywhere unlocks audio, so the floating
  "Tap to enable Azaan sound" pill in `AzaanManager` goes. While audio is still
  locked, the header shows a speaker-off icon; tapping it unlocks too.
- **The floating Guides button goes.** Its contents (bread guide, meal timing,
  hydration) move into Kitchen as a **Guides** view.

## 3. Home

Layout at 1280×800, top to bottom (see `home-v2.html`):

1. **Clock block** (left): greeting (day only), a **split-flap clock**,
   Gregorian date, Hijri date. See `split-flap.html`, option C.
   - One tile per digit (`7` `2` `4`, or `1` `2` `0` `5`), a two-dot colon in
     `accent`, and AM/PM as small text beside the tiles. 12-hour time, no
     leading zero on the hour.
   - Tiles follow the theme: **graphite tiles with light digits at night,
     white card tiles with ink digits by day**. Each tile has a hairline split
     across the middle. Digits are Oswald 500 (self-hosted with `next/font`).
   - When a digit changes, its tile flips: the top half falls (300 ms ease-in),
     then the bottom half lands (300 ms ease-out). Only the tiles that change
     flip. Under `prefers-reduced-motion` the digit just changes.
   - A component of its own (`FlipClock`), so the header's small clock can stay
     plain text. **Weather** (right): current temperature, condition and city,
   today's high and low.
2. **Prayer band**: "Next prayer" name and time on the left; the five times as
   chips with the next one highlighted; the countdown on the right in
   `accent`. Tapping the band opens Faith.
3. **Rotating strip**: one large card that cycles every **15 s** through:
   - **Ayah of the day** (Arabic and Urdu), from `lib/ayat.js`;
   - **Next birthday or anniversary**, with the person's photo, from
     `lib/birthdays.js`;
   - **Today's reminders**, from the same `localStorage` key `RemindersTab`
     uses;
   - **Coming occasion** (Ramadan, Eid…), from `lib/hijriEvents.js`.

   Cards with nothing to show are skipped. Swipe or tap to go to the next
   card; a corner arrow on the card opens its section. On a family birthday,
   or the day before an Eid, that card **stays put** all day. Dots show the
   position.
4. **Dock.**

The current Home pieces this replaces (`HomeTab`, `Hero`, `DailyWordCard`,
`TodayGlance`, `NextPrayerCard`, `DaylightAndOccasion`, `BirthdaysCard`,
`FamilyPhoto`) are retired as their content moves into the new Home. The AC
panel leaves Home for now; the units are off and it can come back as its own
dock item or a Home strip card later. The "today's message" quote
(`lib/quotes.js`) also leaves Home.

## 4. Sections

Each section is converted on its own, in this order, with a check on the
tablet before the next starts:

| # | Step | Views |
|---|---|---|
| 1 | **Foundation + Home** | tokens, type, `ThemeClock`, `Dock`, `SectionHeader`, idle return, banners, audio unlock, new Home |
| 2 | **Faith** | Prayers · Quran · Naats · Duas. Prayers: the five times large, countdown, Azaan on/off and Test. Players get large play and pause controls. |
| 3 | **School** | Tomorrow · Events · Syllabus · Memories. Tomorrow: two children side by side. Events: upcoming list and the calendar table. Memories: photo grid, tap a photo for full screen. |
| 4 | **Reminders** | One list (today, then upcoming), a large **+ Add**, a big check to tick off, delete behind a confirm. |
| 5 | **Kitchen** | Recipes · Grocery · Guides |
| 6 | **Cams** | 2×2 grid of the four cameras; tap one for full screen, tap again to return. |
| 7 | **Night on** | `ThemeClock` starts following the sun; old palette names removed from Tailwind config. |

Until a section is converted it keeps its current look inside the new shell.
That is acceptable because the day theme is close to today's palette.

## Definition of done (per section)

- No palette or raw-hex colours remain in that section's files. Only tokens.
- Every tap target ≥64 px; body text ≥20 px; labels ≥16 px.
- At 1280×800 the document does not scroll in any of the section's views.
- Correct in day and, via `?theme=night`, in night.
- Nothing the section did before is lost.

## Checking

The project has no test suite. Each step adds to one script,
`scripts/check-ui.mjs`, run with Playwright against the dev server. For every
section and view at 1280×800, in both themes, it:

- fails if `document.scrollingElement.scrollHeight > innerHeight`;
- fails if any `button`, `a`, `[role=button]` or `input` is smaller than
  64×64 px;
- fails if any visible text node computes to less than 16 px;
- fails if the section's component files still contain palette or hex colour
  classes (grep, so it does not need the browser);
- saves a screenshot per view and theme to `.playwright-mcp/check-ui/` for
  review.

Playwright is already used through the editor tooling; the script adds
`playwright` as a dev dependency. Every step finishes with the script passing
and a look on the real tablet.

## Out of scope

- New features. Every section keeps exactly what it does today.
- Health and Chores (still hidden).
- AC controls on screen (units off; their code is untouched).
- Portrait layout tuning. The dock layout works on a phone, but the target is
  the landscape tablet.
- Urdu UI copy beyond what exists today (`lib/i18n.js` keeps working).
- Serving changes (HTTPS certificate for the new IP, port 3001). Handled
  separately.

## Risks

- **Fit on 800 px height.** Some views (calendar, a long recipe, a full
  grocery list) cannot fit; they use inner scroll panels. The check script
  allows inner scrolling but not document scrolling.
- **Mixed looks during steps 1–6.** Unconverted sections sit inside the new
  shell in the old style. Night is off until step 7 so this never shows in the
  dark.
- **Fully Kiosk differences.** The tablet's WebView may render fonts or
  `backdrop-filter` differently from desktop Chrome. Each step is checked on
  the tablet, not just in screenshots; night surfaces must not depend on blur
  to be legible.
