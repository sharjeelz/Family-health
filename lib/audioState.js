"use client";

import { useSyncExternalStore } from "react";

// Whether the Azaan is on but the browser has not yet allowed sound (it needs
// one touch first). AzaanManager owns the unlock and publishes the state here;
// the section header reads it to show a speaker-off icon.
let locked = false;
const subscribers = new Set();

export function publishAudioLocked(value) {
  if (locked === value) return;
  locked = value;
  subscribers.forEach((f) => f());
}

export function useAudioLocked() {
  return useSyncExternalStore(
    (f) => {
      subscribers.add(f);
      return () => subscribers.delete(f);
    },
    () => locked,
    () => false
  );
}
