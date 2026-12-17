# Telegram lists and night gate alert — design

**Date:** 2026-12-17
**Status:** design agreed in conversation; awaiting review of this document

Two features, built in this order.

## 1. Fridge lists from Telegram

### Purpose

Whoever is out (usually at the shop) can add to, read and tick off the fridge's
grocery list, and add reminders, from the family Telegram group.

### Storage moves to the server

Today the grocery list (`family-grocery-v1`) and reminders
(`family-reminders-v1`) live only in the tablet's `localStorage`, where a
Telegram message (which reaches the server) cannot get at them. Both move to
MySQL on the home laptop, created on first use like `memories`:

- `grocery_items` (`id` BIGINT PK, `text` VARCHAR(120), `done` TINYINT,
  `created_at`, `done_at` NULL, `source` 'tablet'|'telegram', `added_by` NULL)
- `reminders` (`id` BIGINT PK, `text` VARCHAR(200), `time` CHAR(5) NULL,
  `repeat_rule` VARCHAR(8) NULL, `sound` VARCHAR(16) NULL, `due` BIGINT NULL,
  `done` TINYINT, `created_at`, `source`, `added_by`)

The field meanings are exactly today's `localStorage` shapes (`repeat` becomes
`repeat_rule`; `due` is epoch ms for one-offs), so the existing UI logic and
`lib/homeStrip.js` keep working on the same objects.

- `lib/lists.js` (server): `grocery.list/add/setDone/remove/clearDone`,
  `reminders.list/add/update/setDone/remove`. Duplicate grocery text
  (case-insensitive, among not-done items) is not added twice.
- `app/api/grocery/route.js`, `app/api/reminders/route.js`: GET the list,
  POST add, PATCH (done / edit), DELETE. JSON, `{ ok, items }`.
- `lib/useSharedList.js` (client): fetches a list, refetches every 10 s while
  the page is visible, applies changes optimistically and rolls back on error.
  `GroceryTab`, `RemindersTab`, `ReminderWatcher` and `HomeStrip` read through
  it instead of `localStorage`.
- **One-time migration:** on first load, if the server list is empty and
  `localStorage` still holds items, the tablet POSTs them, then sets
  `lists-migrated-v1`. The old keys are left in place, unused, as a fallback.
- When the database is unreachable the lists say so ("Can't reach the list"),
  as the calendar does, instead of looking empty.
- `reminder-fired-v1` (which alerts already fired) stays per-tablet in
  `localStorage`: it is about this screen's banners, not the list.

### Commands

Parsed by a pure function `parseCommand(text, now)` in `lib/listCommands.js`
(unit-tested), acted on in `lib/commands.js`, which already receives every group
message via `drain()`.

| Command | Effect | Reply |
|---|---|---|
| `/buy milk, eggs, atta` (commas or new lines) | add each; skip ones already on the list | "Added milk, eggs, atta. 7 to buy." / "Milk was already on the list." |
| `/list` | — | numbered to-buy list, or "Nothing to buy." |
| `/got milk` | tick the first not-done item whose text contains "milk" (case-insensitive); exact match wins | "Ticked Milk. 6 left." / "No 'milk' on the list." / if several match, lists them and asks which |
| `/remind TEXT [WHEN] [TIME]` | add a reminder | "Reminder: Dentist — Fri 18 Dec, 4:00 PM" |

`/remind` grammar, case-insensitive, `WHEN` and `TIME` at the end:
- `WHEN`: `today`, `tomorrow`, a weekday (`sun`…`sat` or full name, meaning
  every week, as today's repeat options), `daily`. Omitted with a time = the
  next time that clock time comes round (today if still ahead, else tomorrow),
  repeat `once`.
- `TIME`: `4pm`, `4:30pm`, `16:30`, `4.30 pm`.
- `today`/`tomorrow` + time → repeat `once` with `due` on that day.
- No `WHEN` and no `TIME` → an untimed to-do.
- A `WHEN` without a `TIME`, or a time that can't be read → no reminder is
  added; the bot replies how to write it. It never guesses.

Commands are accepted only from `TELEGRAM_SOS_CHAT_ID` (the family group), as
today. `added_by` stores the sender's first name; the bot does not show it on
the tablet. `scripts/telegram-menu.mjs` adds `buy`, `list`, `got`, `remind`.

**Known limit:** messages are drained when the tablet polls `/api/call` and
`/api/sos/replies`, which it does every few seconds all day. With the tablet
off, commands wait and are handled when it is back.

## 2. Night gate alert — Front Street

### Purpose

At night, tell the family when a person is at the front of the house, with a
photo.

### Listening

- `lib/gateWatch.js` (server): one long-lived digest-authenticated connection
  to `/ISAPI/Event/notification/alertStream` on the recorder, parsed as the
  multipart stream of `<EventNotificationAlert>` XML it is. Reconnects with
  backoff (5 s doubling to 5 min). A single instance per server process
  (module-level singleton), started by the first call to `ensureWatching()`.
- `ensureWatching()` is called from `app/api/gate/route.js`, which the tablet
  polls every 15 s. There is no other startup hook in `next dev`, and the
  tablet is always polling.
- An event counts when all of these hold:
  - `channelID` = the Front Street channel (`GATE_CAMERA`, default `3`),
  - `eventType` is `VMD`, `fielddetection` or `linedetection`, with
    `eventState` `active`,
  - its target type, where present, is `human` (vehicles ignored),
  - the time is between **Isha and the next Fajr** (Umm al-Qura times from
    Aladhan for Riyadh's coordinates, fetched server-side once a day; if
    unavailable, 19:00–05:00),
  - no alert for this camera in the last **2 minutes**.
- Heartbeat events (`videoloss` inactive) are ignored.

### What happens

1. `snapshot(GATE_CAMERA)` (existing) → `sendPhoto` to the family group with
   the caption "Someone at the front — 11:42 PM".
2. The alert (time, a snapshot id) is kept in memory; `GET /api/gate` returns
   the latest alert from the last 60 s. A new `GateAlert` component polls it
   and shows a silent banner with the photo; tapping opens Cams; it closes by
   itself after 60 s.
3. Failures (recorder or Telegram down) are logged and do not stop the watcher.

### Setup on the recorder (one-time, by hand)

Front Street → Motion Detection (or Intrusion Detection) → Linkage Action →
tick **Notify Surveillance Center**. If people walking past on the street
trigger it too often, draw an Intrusion zone just around the gate with target
type Human and use that instead. `GATE_CAMERA` and `GATE_ENABLED=1` go in
`.env.local`.

### Testing

- `parseCommand` and the night-window / cool-down / event-filter logic are pure
  functions with unit tests (`tests/listCommands.test.mjs`,
  `tests/gateWatch.test.mjs`), including a captured sample of the recorder's
  XML.
- `POST /api/gate/test` sends one alert immediately, ignoring the night window
  and cool-down, to check the photo reaches Telegram and the tablet.
- The UI checks (`npm run check:ui`) cover the reworked list screens.

## Out of scope

Editing or deleting reminders from Telegram; a `/away` mode; alerts from the
other three cameras; video clips.

## Build order

1. Server lists, API routes, `useSharedList`, migration; tablet screens moved
   onto them (verify nothing is lost).
2. `parseCommand` + tests; commands in the bot; bot menu.
3. Gate event parsing, night window, cool-down + tests.
4. `gateWatch` stream, `/api/gate`, the `GateAlert` banner, test endpoint.
5. Recorder setup instructions; check on the home laptop.
