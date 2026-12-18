// The Ramadan fasting tracker and khatm progress, kept in MySQL. SERVER ONLY.
import { query } from "./db";
import { isHouseholdId } from "./household";

const STATUSES = new Set(["fasted", "half", "none"]);

let ready = null;
function ensure() {
  if (ready) return ready;
  ready = (async () => {
    await query(`CREATE TABLE IF NOT EXISTS ramadan_fasts (
      year    SMALLINT NOT NULL,             -- Hijri year
      day     TINYINT NOT NULL,              -- 1..30
      person  VARCHAR(32) NOT NULL,
      status  VARCHAR(8) NOT NULL,           -- fasted | half | none
      PRIMARY KEY (year, day, person)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await query(`CREATE TABLE IF NOT EXISTS ramadan_quran (
      year    SMALLINT NOT NULL,
      person  VARCHAR(32) NOT NULL,
      juz     TINYINT NOT NULL DEFAULT 0,    -- 0..30
      PRIMARY KEY (year, person)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

function check(year, person) {
  if (!Number.isInteger(year) || year < 1400 || year > 1600) throw new Error("Bad year");
  if (!isHouseholdId(person)) throw new Error("Unknown person");
}

export async function load(year) {
  await ensure();
  const fasts = await query("SELECT day, person, status FROM ramadan_fasts WHERE year = ?", [year]);
  const quran = await query("SELECT person, juz FROM ramadan_quran WHERE year = ?", [year]);
  return {
    fasts: fasts.map((r) => ({ day: Number(r.day), person: r.person, status: r.status })),
    quran: Object.fromEntries(quran.map((r) => [r.person, Number(r.juz)])),
  };
}

// status null clears the square.
export async function setFast(year, day, person, status) {
  check(year, person);
  if (!Number.isInteger(day) || day < 1 || day > 30) throw new Error("Bad day");
  await ensure();
  if (status == null) {
    await query("DELETE FROM ramadan_fasts WHERE year = ? AND day = ? AND person = ?", [year, day, person]);
    return;
  }
  if (!STATUSES.has(status)) throw new Error("Bad status");
  await query(
    "INSERT INTO ramadan_fasts (year, day, person, status) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status)",
    [year, day, person, status]
  );
}

export async function addJuz(year, person, delta) {
  check(year, person);
  const d = Math.max(-1, Math.min(1, Math.trunc(Number(delta) || 0)));
  await ensure();
  await query(
    `INSERT INTO ramadan_quran (year, person, juz) VALUES (?, ?, GREATEST(0, LEAST(30, ?)))
     ON DUPLICATE KEY UPDATE juz = GREATEST(0, LEAST(30, juz + ?))`,
    [year, person, d, d]
  );
}
