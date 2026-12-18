"use client";

import { useState, useEffect } from "react";
import { REMINDER_SOUNDS, soundById } from "../lib/sounds";
import { playSound } from "../lib/audio";
import Icon from "./Icon";
import ScrollPanel from "./ScrollPanel";
import ComingUp from "./ComingUp";
import { useSharedList } from "../lib/useSharedList";


const REPEATS = [
  { v: "once", label: "Once" },
  { v: "daily", label: "Every day" },
  { v: "sun", label: "Sunday" },
  { v: "mon", label: "Monday" },
  { v: "tue", label: "Tuesday" },
  { v: "wed", label: "Wednesday" },
  { v: "thu", label: "Thursday" },
  { v: "fri", label: "Friday" },
  { v: "sat", label: "Saturday" },
];

function pad(n) {
  return String(n).padStart(2, "0");
}
function to12h(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const ap = h < 12 ? "AM" : "PM";
  return `${((h + 11) % 12) + 1}:${pad(m)} ${ap}`;
}
// Next moment "HH:MM" occurs (today if still ahead, else tomorrow).
function nextOccurrence(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const t = new Date();
  t.setHours(h, m, 0, 0);
  if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1);
  return t.getTime();
}
function scheduleLabel(r) {
  if (!r.time) return null;
  const dayMap = { once: "", daily: "Every day · ", sun: "Sun · ", mon: "Mon · ", tue: "Tue · ", wed: "Wed · ", thu: "Thu · ", fri: "Fri · ", sat: "Sat · " };
  return (dayMap[r.repeat] || "") + to12h(r.time);
}

// Reminders live on the server, shared with the family Telegram group's
// /remind.
function TodoView() {
  const { items, status, error, change } = useSharedList("reminders");
  const [text, setText] = useState("");
  const [time, setTime] = useState("");
  const [repeat, setRepeat] = useState("once");
  const [sound, setSound] = useState("chime");
  const [editingId, setEditingId] = useState(null);
  const ready = status !== "loading";

  function resetForm() {
    setText("");
    setTime("");
    setRepeat("once");
    setSound("chime");
    setEditingId(null);
  }

  function save() {
    const t = text.trim();
    if (!t) return;
    const fields = { text: t, time: time || null, repeat: time ? repeat : null, sound: time ? sound : null };
    const due = time && repeat === "once" ? nextOccurrence(time) : null;
    if (editingId != null) {
      const id = editingId;
      change(
        (list) => list.map((it) => (it.id === id ? { ...it, ...fields, due } : it)),
        "PATCH",
        { id, ...fields, due }
      );
      // let the edited reminder alert again with its new schedule
      try {
        const f = JSON.parse(window.localStorage.getItem("reminder-fired-v1") || "{}");
        delete f[editingId];
        window.localStorage.setItem("reminder-fired-v1", JSON.stringify(f));
      } catch {}
    } else {
      const item = { id: Date.now(), done: false, ...fields, due };
      change((list) => [item, ...list], "POST", item);
    }
    resetForm();
  }

  function startEdit(r) {
    setEditingId(r.id);
    setText(r.text);
    setTime(r.time || "");
    setRepeat(r.repeat || "once");
    setSound(r.sound || "chime");
  }

  function toggle(id) {
    const it = items.find((i) => i.id === id);
    if (!it) return;
    change(
      (list) => list.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
      "PATCH",
      { id, done: !it.done }
    );
  }
  function remove(id) {
    change((list) => list.filter((i) => i.id !== id), "DELETE", null, `?id=${id}`);
    setConfirming(null);
    if (editingId === id) resetForm();
  }

  // Delete takes two taps: the first turns the button into "Delete?", which
  // lasts four seconds. A child's stray tap cannot remove anything.
  const [confirming, setConfirming] = useState(null);
  useEffect(() => {
    if (confirming == null) return;
    const t = setTimeout(() => setConfirming(null), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  const active = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  const field =
    "h-16 rounded-2xl border border-line bg-raised px-5 text-xl text-fg placeholder:text-muted focus:outline-none focus:border-accent";

  function Row({ it }) {
    const isDone = it.done;
    const editing = editingId === it.id;
    return (
      <li
        className={`flex items-center gap-4 rounded-2xl border px-3 py-2 ${
          editing ? "border-accent bg-accent/10" : "border-line bg-surface"
        } ${isDone ? "opacity-60" : ""}`}
      >
        <button
          onClick={() => toggle(it.id)}
          aria-label={isDone ? "Mark not done" : "Mark done"}
          className={`shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center transition active:scale-[0.95] ${
            isDone ? "bg-good text-on-inverse" : "bg-raised text-muted border-2 border-line"
          }`}
        >
          {isDone && <Icon name="check" className="w-8 h-8" />}
        </button>
        <span className="flex-1 min-w-0">
          <span className={`block text-2xl text-fg leading-snug ${isDone ? "line-through" : ""}`}>{it.text}</span>
          {!isDone && scheduleLabel(it) && (
            <span className="inline-block text-base font-600 text-accent mt-1">{scheduleLabel(it)}</span>
          )}
        </span>
        {!isDone && (
          <button
            onClick={() => startEdit(it)}
            aria-label="Edit"
            className="shrink-0 w-16 h-16 rounded-2xl bg-raised text-fg flex items-center justify-center active:scale-[0.95] transition"
          >
            <Icon name="pencil" className="w-7 h-7" />
          </button>
        )}
        {confirming === it.id ? (
          <button
            onClick={() => remove(it.id)}
            className="shrink-0 h-16 px-5 rounded-2xl bg-danger text-on-inverse text-xl font-700 active:scale-[0.95] transition"
          >
            Delete?
          </button>
        ) : (
          <button
            onClick={() => setConfirming(it.id)}
            aria-label="Delete"
            className="shrink-0 w-16 h-16 rounded-2xl bg-raised text-muted flex items-center justify-center active:scale-[0.95] transition"
          >
            <Icon name="trash" className="w-7 h-7" />
          </button>
        )}
      </li>
    );
  }

  return (
    <div data-ui="converted" className="grid grid-cols-[1.4fr_1fr] gap-5 h-full">
      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
        <h2 className="font-title text-3xl text-fg mb-4">
          To do{active.length > 0 && <span className="text-muted"> · {active.length}</span>}
        </h2>
        {status === "error" ? (
          <div className="rounded-2xl border border-dashed border-line bg-raised p-6">
            <p className="text-xl font-700 text-fg">Can&apos;t reach the reminders</p>
            <p className="text-base text-muted mt-1">{error}</p>
          </div>
        ) : ready && items.length === 0 ? (
          <p className="text-xl text-muted">Nothing yet. Add the first family reminder on the right.</p>
        ) : (
          <ScrollPanel className="flex-1">
            <ul className="space-y-3">
              {active.map((it) => (
                <Row key={it.id} it={it} />
              ))}
            </ul>
            {done.length > 0 && (
              <>
                <p className="text-base font-700 uppercase tracking-[0.18em] text-muted mt-8 mb-3">Done</p>
                <ul className="space-y-3">
                  {done.map((it) => (
                    <Row key={it.id} it={it} />
                  ))}
                </ul>
              </>
            )}
          </ScrollPanel>
        )}
      </section>

      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col gap-4">
        <h2 className="font-title text-3xl text-fg">{editingId ? "Edit reminder" : "New reminder"}</h2>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          placeholder="What needs remembering?"
          aria-label="Reminder"
          className={field}
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label="Reminder time"
            className={field}
          />
          <select value={repeat} onChange={(e) => setRepeat(e.target.value)} aria-label="Repeat" className={field}>
            {REPEATS.map((r) => (
              <option key={r.v} value={r.v}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-3">
          <select
            value={sound}
            onChange={(e) => setSound(e.target.value)}
            aria-label="Alert sound"
            className={`${field} flex-1 min-w-0`}
          >
            {REMINDER_SOUNDS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            onClick={() => playSound(soundById(sound))}
            aria-label="Preview sound"
            className="shrink-0 h-16 px-5 rounded-2xl bg-raised text-fg text-xl font-600 flex items-center gap-2 active:scale-[0.97] transition"
          >
            <Icon name="play" className="w-6 h-6" />
            Test
          </button>
        </div>
        <p className="text-base text-muted">
          Add a time to get a sound and a banner when it&apos;s due, on any screen.
        </p>
        <div className="mt-auto flex gap-3">
          {editingId && (
            <button
              onClick={resetForm}
              className="h-16 px-6 rounded-2xl bg-raised text-fg text-xl font-600 active:scale-[0.97] transition"
            >
              Cancel
            </button>
          )}
          <button
            onClick={save}
            disabled={!text.trim()}
            className="flex-1 h-16 rounded-2xl bg-inverse text-on-inverse text-xl font-700 active:scale-[0.97] transition disabled:opacity-40"
          >
            {editingId ? "Save changes" : "+ Add reminder"}
          </button>
        </div>
      </section>
    </div>
  );
}

// Reminders: the to-do list, or everything coming up (birthdays,
// anniversaries, Islamic occasions).
export default function RemindersTab({ view = "todo" }) {
  if (view === "coming") {
    return (
      <div data-ui="converted" className="h-full">
        <ComingUp />
      </div>
    );
  }
  return <TodoView />;
}
