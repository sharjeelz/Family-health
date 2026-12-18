# Ramadan mode — design

**Date:** 2026-12-18
**Status:** agreed in conversation; being built

## When it is on

- **Active** from Maghrib on the evening before 1 Ramadan (the first Taraweeh)
  until Maghrib on the last day of Ramadan, by the Umm al-Qura calendar the app
  already uses (`Intl` `islamic-umalqura`).
- The evening before: a banner on Home, "Ramadan starts tomorrow, in shā'
  Allāh". The month has 29 or 30 days; the calendar says which.
- `RAMADAN_SHIFT` (`1` or `-1`, default `0`) in `.env.local` moves every
  Ramadan date by a day when the moon sighting differs from the calendar. The
  tablet reads it from the server, so both sides agree.
- `?ramadan=12` previews Day 12 at any time, for testing and screenshots.
- **Sehri ends at Fajr** (Umm al-Qura, as in Saudi Arabia), not at a
  precautionary Imsak. **Iftar is Maghrib.**

## Household

`lib/household.js`: Sharjeel, Hifza, Zohaib, Zainab, with the photos the app
already has. Used by the fasting tracker and khatm progress.

## Home

- The prayer band becomes a **Ramadan band**: "Day 12 of Ramadan", "Sehri ends
  4:47 AM · Iftar 5:21 PM", a large countdown to whichever comes next, and the
  next prayer in smaller type. Tapping it opens Faith → Ramadan.
- The rotating strip gains two cards: **Who's fasting today** (from the
  tracker), and on odd nights of the last ten, after Maghrib, **Tonight may be
  Laylat al-Qadr** with its dua. The Laylat al-Qadr card holds the strip that
  evening, as birthdays do.

## Faith → Ramadan (a view shown only while active)

- **Fasting tracker:** the household × the month's days. Tapping today's (or an
  earlier day's) square cycles: fasted → half fast → not fasting → blank.
  Totals per person.
- **Quran khatm:** each person's juz count (0–30) with large −1 / +1, a family
  total, and "on track" against one juz a day.
- **Duas**, large Arabic with Urdu:
  - ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ (Abu Dawud 2357)
  - اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ (Abu Dawud 2358)
  - اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي (Tirmidhi 3513), for Laylat al-Qadr
- **Last ten nights**, with the odd nights marked and tonight highlighted.

## Alerts

- **Sehri − 30 min:** Telegram "Sehri ends in 30 minutes — 4:47 AM", and on
  the tablet a gentle chime plus a banner.
- **Iftar − 15 min:** Telegram "Iftar in 15 minutes — 5:21 PM". The Azaan
  still plays at Maghrib as now.
- Sent by the server once per day each (`lib/ramadanAlerts.js`), on a 30-second
  tick started by the tablet's first poll, so they continue if the tablet is
  later switched off. Each has a 10-minute window: a server that was down at
  the exact minute still sends it if it comes back within ten minutes, and never
  sends it late after that.
- The tablet's chime and banner come from its own watcher, once per day,
  remembered in `localStorage`.

## Storage

MySQL, created on first use like the lists:

- `ramadan_fasts` (`year` = Hijri year, `day`, `person`, `status`
  'fasted'|'half'|'none'), primary key (`year`, `day`, `person`)
- `ramadan_quran` (`year`, `person`, `juz` 0–30), primary key (`year`, `person`)

`/api/ramadan`: GET returns the shift, this year's fasts and juz counts; POST
sets a fast or changes a juz count. Writes go through `rejectCrossSite`.

## Testing

Pure, unit-tested functions in `lib/ramadan.js`: the active window and day
number (including the evening before, the 29/30-day month and the shift),
which of Sehri and Iftar is next, the last-ten odd nights, and when each alert
is due. The screens are checked with `?ramadan=…` and `npm run check:ui`.

## Out of scope

Taraweeh tracking, sadaqah or zakat, and a per-person Telegram summary.
