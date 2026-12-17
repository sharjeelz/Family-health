"use client";

import { useState, useEffect } from "react";
import ShareList from "./ShareList";
import Icon from "./Icon";
import { useSharedList } from "../lib/useSharedList";
import ScrollPanel from "./ScrollPanel";


// Common household staples for one-tap adds (plain names — add the rest manually).
const STAPLES = [
  "Atta",
  "Rice",
  "Sugar",
  "Tea",
  "Cooking oil",
  "Ghee",
  "Milk",
  "Eggs",
  "Bread",
  "Yogurt",
  "Chicken",
  "Daal",
  "Onions",
  "Potatoes",
  "Tomatoes",
  "Salt",
  "Fruit",
  "Vegetables",
];

// The list lives on the server, shared with the family Telegram group's /buy,
// /list and /got.
export default function GroceryTab() {
  const { items, status, error, change } = useSharedList("grocery");
  const [text, setText] = useState("");
  const ready = status !== "loading";

  function addText(value) {
    const t = value.trim();
    if (!t) return;
    // avoid duplicating an item that's already on the list (case-insensitive)
    if (items.some((it) => !it.done && it.text.toLowerCase() === t.toLowerCase())) return;
    const id = Date.now();
    change((list) => [{ id, text: t, done: false }, ...list], "POST", { text: t, id });
  }

  function add() {
    addText(text);
    setText("");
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
  }

  // Deleting an item, or clearing everything bought, takes two taps: the
  // first asks, for four seconds.
  const [confirming, setConfirming] = useState(null);
  useEffect(() => {
    if (confirming == null) return;
    const t = setTimeout(() => setConfirming(null), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  function clearDone() {
    change((list) => list.filter((i) => !i.done), "DELETE", null, "?done=1");
  }

  const active = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const onList = new Set(items.map((i) => i.text.toLowerCase()));

  function Row({ it }) {
    return (
      <li className={`flex items-center gap-4 rounded-2xl border border-line bg-surface px-3 py-2 ${it.done ? "opacity-60" : ""}`}>
        <button
          onClick={() => toggle(it.id)}
          aria-label={it.done ? "Mark not bought" : "Mark bought"}
          className={`shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center transition active:scale-[0.95] ${
            it.done ? "bg-good text-on-inverse" : "bg-raised text-muted border-2 border-line"
          }`}
        >
          {it.done && <Icon name="check" className="w-8 h-8" />}
        </button>
        <span className={`flex-1 text-2xl text-fg ${it.done ? "line-through" : ""}`}>{it.text}</span>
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
            aria-label={`Delete ${it.text}`}
            className="shrink-0 w-16 h-16 rounded-2xl bg-raised text-muted flex items-center justify-center active:scale-[0.95] transition"
          >
            <Icon name="trash" className="w-7 h-7" />
          </button>
        )}
      </li>
    );
  }

  return (
    <div className="grid grid-cols-[1.3fr_1fr] gap-5 h-full">
      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-title text-3xl text-fg">
            To buy{active.length > 0 && <span className="text-muted"> · {active.length}</span>}
          </h2>
          {done.length > 0 &&
            (confirming === "clear" ? (
              <button
                onClick={() => {
                  clearDone();
                  setConfirming(null);
                }}
                className="h-16 px-5 rounded-2xl bg-danger text-on-inverse text-xl font-700 active:scale-[0.97] transition"
              >
                Clear {done.length}?
              </button>
            ) : (
              <button
                onClick={() => setConfirming("clear")}
                className="h-16 px-5 rounded-2xl bg-raised text-fg text-xl font-600 active:scale-[0.97] transition"
              >
                Clear bought
              </button>
            ))}
        </div>

        {status === "error" ? (
          <div className="rounded-2xl border border-dashed border-line bg-raised p-6">
            <p className="text-xl font-700 text-fg">Can&apos;t reach the list</p>
            <p className="text-base text-muted mt-1">{error}</p>
          </div>
        ) : ready && items.length === 0 ? (
          <p className="text-xl text-muted">The list is empty. Add items on the right.</p>
        ) : (
          <ScrollPanel className="flex-1">
            <ul className="space-y-3">
              {active.map((it) => (
                <Row key={it.id} it={it} />
              ))}
            </ul>
            {done.length > 0 && (
              <>
                <p className="text-base font-700 uppercase tracking-[0.18em] text-muted mt-8 mb-3">Bought</p>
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

      <section className="rounded-3xl bg-surface border border-line shadow-tile p-6 flex flex-col min-h-0">
        <div className="flex gap-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Add an item…"
            aria-label="Grocery item"
            className="flex-1 min-w-0 h-16 rounded-2xl border border-line bg-raised px-5 text-xl text-fg placeholder:text-muted focus:outline-none focus:border-accent"
          />
          <button
            onClick={add}
            disabled={!text.trim()}
            className="shrink-0 h-16 px-6 rounded-2xl bg-inverse text-on-inverse text-xl font-700 active:scale-[0.97] transition disabled:opacity-40"
          >
            Add
          </button>
        </div>

        <p className="text-base font-700 uppercase tracking-[0.18em] text-muted mt-6 mb-3">Quick add</p>
        <ScrollPanel className="flex-1">
          <div className="flex flex-wrap gap-2">
            {STAPLES.map((s) => {
              const already = onList.has(s.toLowerCase());
              return (
                <button
                  key={s}
                  onClick={() => addText(s)}
                  disabled={already}
                  className={`min-h-[64px] min-w-[64px] rounded-2xl px-4 text-lg font-600 border transition active:scale-[0.97] ${
                    already ? "bg-good/10 border-good/30 text-good" : "bg-raised border-line text-fg"
                  }`}
                >
                  {already ? "✓ " : "+ "}
                  {s}
                </button>
              );
            })}
          </div>
        </ScrollPanel>

        <ShareList title="Shopping list" lines={active.map((it) => it.text)} disabled={active.length === 0} />
      </section>
    </div>
  );
}
