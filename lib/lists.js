// The grocery list and family reminders, kept in MySQL so the tablet and the
// Telegram group share one copy. SERVER ONLY.
//
// They used to live in the tablet's localStorage, where a message sent to the
// bot (which reaches the server) could never get at them. Rows come back in
// the same shape the screens always used, so the UI and lib/homeStrip.js did
// not have to change their logic: `repeat` is still `repeat`, `due` is still
// epoch milliseconds, `done` is a boolean.
import { query } from "./db";

// Created on first use, like the memories table, so nobody has to remember to
// run a migration before the first item is added.
let ready = null;
function ensure() {
  if (ready) return ready;
  ready = (async () => {
    await query(`CREATE TABLE IF NOT EXISTS grocery_items (
      id          BIGINT PRIMARY KEY,
      text        VARCHAR(120) NOT NULL,
      done        TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      done_at     DATETIME NULL,
      source      VARCHAR(10) NOT NULL DEFAULT 'tablet',
      added_by    VARCHAR(60) NULL,
      KEY idx_done (done)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await query(`CREATE TABLE IF NOT EXISTS reminders (
      id          BIGINT PRIMARY KEY,
      text        VARCHAR(200) NOT NULL,
      time        CHAR(5) NULL,               -- "HH:MM", or NULL for an open to-do
      repeat_rule VARCHAR(8) NULL,            -- once, daily, sun..sat
      sound       VARCHAR(16) NULL,
      due         BIGINT NULL,                -- epoch ms, one-offs only
      done        TINYINT(1) NOT NULL DEFAULT 0,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      source      VARCHAR(10) NOT NULL DEFAULT 'tablet',
      added_by    VARCHAR(60) NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  })().catch((err) => {
    ready = null; // let the next call try again rather than failing forever
    throw err;
  });
  return ready;
}

// Ids are milliseconds, as the tablet always made them; a counter keeps two
// items added in the same millisecond (a /buy with several) apart.
let lastId = 0;
function newId() {
  lastId = Math.max(Date.now(), lastId + 1);
  return lastId;
}

const clean = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

// --- grocery -----------------------------------------------------------------

const groceryRow = (r) => ({ id: Number(r.id), text: r.text, done: Boolean(r.done) });

export const grocery = {
  async list() {
    await ensure();
    const rows = await query("SELECT id, text, done FROM grocery_items ORDER BY done, id DESC");
    return rows.map(groceryRow);
  },

  // Adds each text not already on the list (case-insensitive, among items not
  // yet bought). Returns { added: [...], skipped: [...] }.
  async add(texts, { source = "tablet", addedBy = null, id } = {}) {
    await ensure();
    const open = await query("SELECT LOWER(text) AS t FROM grocery_items WHERE done = 0");
    const have = new Set(open.map((r) => r.t));
    const added = [];
    const skipped = [];
    for (const raw of [].concat(texts)) {
      const text = clean(raw, 120);
      if (!text) continue;
      if (have.has(text.toLowerCase())) {
        skipped.push(text);
        continue;
      }
      const rowId = id && added.length === 0 ? Number(id) : newId();
      await query("INSERT INTO grocery_items (id, text, source, added_by) VALUES (?, ?, ?, ?)", [
        rowId,
        text,
        source,
        addedBy,
      ]);
      have.add(text.toLowerCase());
      added.push({ id: rowId, text, done: false });
    }
    return { added, skipped };
  },

  async setDone(id, done) {
    await ensure();
    await query("UPDATE grocery_items SET done = ?, done_at = IF(?, NOW(), NULL) WHERE id = ?", [
      done ? 1 : 0,
      done ? 1 : 0,
      id,
    ]);
  },

  async remove(id) {
    await ensure();
    await query("DELETE FROM grocery_items WHERE id = ?", [id]);
  },

  async clearDone() {
    await ensure();
    await query("DELETE FROM grocery_items WHERE done = 1");
  },

  // The tablet's old localStorage list, merged in. Items keep the ids the
  // tablet gave them, so importing the same list twice adds nothing; an item
  // already on the list under another id (added from Telegram meanwhile) is
  // skipped too.
  async importAll(items) {
    await ensure();
    const open = await query("SELECT LOWER(text) AS t FROM grocery_items WHERE done = 0");
    const have = new Set(open.map((r) => r.t));
    let count = 0;
    for (const it of Array.isArray(items) ? items : []) {
      const text = clean(it?.text, 120);
      if (!text || (!it.done && have.has(text.toLowerCase()))) continue;
      const r = await query("INSERT IGNORE INTO grocery_items (id, text, done) VALUES (?, ?, ?)", [
        Number(it.id) || newId(),
        text,
        it.done ? 1 : 0,
      ]);
      if (r.affectedRows) count++;
      if (!it.done) have.add(text.toLowerCase());
    }
    return count;
  },
};

// --- reminders ---------------------------------------------------------------

const reminderRow = (r) => ({
  id: Number(r.id),
  text: r.text,
  time: r.time || null,
  repeat: r.repeat_rule || null,
  sound: r.sound || null,
  due: r.due == null ? null : Number(r.due),
  done: Boolean(r.done),
});

function reminderFields(f) {
  const time = /^\d{2}:\d{2}$/.test(f.time || "") ? f.time : null;
  return {
    text: clean(f.text, 200),
    time,
    repeat: time ? clean(f.repeat || "once", 8) : null,
    sound: time ? clean(f.sound || "chime", 16) : null,
    due: time && Number.isFinite(Number(f.due)) && f.due != null ? Number(f.due) : null,
  };
}

export const reminders = {
  async list() {
    await ensure();
    const rows = await query(
      "SELECT id, text, time, repeat_rule, sound, due, done FROM reminders ORDER BY done, id DESC"
    );
    return rows.map(reminderRow);
  },

  async add(fields, { source = "tablet", addedBy = null } = {}) {
    await ensure();
    const f = reminderFields(fields);
    if (!f.text) throw new Error("A reminder needs some text");
    const id = fields.id ? Number(fields.id) : newId();
    await query(
      `INSERT INTO reminders (id, text, time, repeat_rule, sound, due, done, source, added_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, f.text, f.time, f.repeat, f.sound, f.due, fields.done ? 1 : 0, source, addedBy]
    );
    return { id, ...f, done: Boolean(fields.done) };
  },

  async update(id, fields) {
    await ensure();
    const f = reminderFields(fields);
    if (!f.text) throw new Error("A reminder needs some text");
    await query("UPDATE reminders SET text = ?, time = ?, repeat_rule = ?, sound = ?, due = ? WHERE id = ?", [
      f.text,
      f.time,
      f.repeat,
      f.sound,
      f.due,
      id,
    ]);
  },

  async setDone(id, done) {
    await ensure();
    await query("UPDATE reminders SET done = ? WHERE id = ?", [done ? 1 : 0, id]);
  },

  async remove(id) {
    await ensure();
    await query("DELETE FROM reminders WHERE id = ?", [id]);
  },

  // As grocery.importAll: merged in by the tablet's own ids, so a second
  // import adds nothing.
  async importAll(items) {
    await ensure();
    let count = 0;
    for (const it of Array.isArray(items) ? items : []) {
      if (!clean(it?.text, 200) || !Number(it.id)) continue;
      const [{ n }] = await query("SELECT COUNT(*) AS n FROM reminders WHERE id = ?", [Number(it.id)]);
      if (n) continue;
      try {
        await reminders.add({ ...it, id: Number(it.id) });
        count++;
      } catch {}
    }
    return count;
  },
};
