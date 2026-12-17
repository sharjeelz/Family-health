"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The grocery list or reminders, as kept on the server (see lib/lists.js).
// Refetches every 10 seconds while the page is visible, so something added
// from Telegram turns up on the fridge on its own. Changes show at once and
// are put back if the server refuses them.
//
// `kind` is "grocery" or "reminders".
const REFRESH_MS = 10000;

// The lists used to live in this tablet's localStorage. Called once when the
// dashboard loads: sends whatever is there up to the server, which merges it
// by the tablet's own ids, so running it again adds nothing. The old keys are
// left in place, unused.
const MIGRATED = "lists-migrated-v1";
const LEGACY = { grocery: "family-grocery-v1", reminders: "family-reminders-v1" };

export async function migrateLegacyLists() {
  let done;
  try {
    done = JSON.parse(window.localStorage.getItem(MIGRATED) || "{}");
  } catch {
    done = {};
  }
  for (const [kind, key] of Object.entries(LEGACY)) {
    if (done[kind]) continue;
    let old = [];
    try {
      old = JSON.parse(window.localStorage.getItem(key) || "[]");
    } catch {}
    try {
      if (Array.isArray(old) && old.length) {
        const res = await fetch(`/api/${kind}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ import: old }),
        });
        if (!(await res.json()).ok) continue; // server not reachable: try next load
      }
      done[kind] = true;
      window.localStorage.setItem(MIGRATED, JSON.stringify(done));
    } catch {}
  }
}

export function useSharedList(kind) {
  const url = `/api/${kind}`;
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState(null);
  const busy = useRef(0); // while a change is in flight, a poll must not undo it on screen

  const apply = useCallback((d) => {
    if (!d.ok) throw new Error(d.error || "The list could not be reached");
    setItems(d.items);
    setStatus("ready");
    setError(null);
  }, []);

  const send = useCallback(
    async (method, body, query = "") => {
      const res = await fetch(url + query, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      return res.json();
    },
    [url]
  );

  const refresh = useCallback(async () => {
    if (busy.current) return;
    try {
      const d = await send("GET");
      if (busy.current) return;
      apply(d);
    } catch (err) {
      setStatus((s) => (s === "ready" ? s : "error")); // keep showing what we had
      setError(err.message);
    }
  }, [send, apply]);

  useEffect(() => {
    refresh();
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  // Runs a change: shows `optimistic(items)` at once, then the server's answer.
  const change = useCallback(
    async (optimistic, method, body, query) => {
      const before = items;
      if (optimistic) setItems(optimistic(items));
      busy.current++;
      try {
        const d = await send(method, body, query);
        apply(d);
        return d;
      } catch (err) {
        setItems(before);
        setError(err.message);
        return null;
      } finally {
        busy.current--;
      }
    },
    [items, send, apply]
  );

  return { items, status, error, refresh, change };
}
