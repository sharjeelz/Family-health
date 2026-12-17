"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchJson } from "../lib/fetchJson";

// How often each tile pulls a fresh frame. Stills rather than video: the
// recorder speaks RTSP, which no browser plays, and transcoding every camera
// would cost more than this screen is worth. About a second and a half reads
// as live for "is the car there, who is at the gate".
const REFRESH_MS = 1500;

// Leaving a live view of your gate on a screen in the kitchen is a different
// thing from leaving a prayer countdown there, so the tab returns itself to
// the grid — and stops fetching — after a while untouched.
const IDLE_MS = 5 * 60 * 1000;

function Tile({ camera, name, big, onOpen }) {
  const [src, setSrc] = useState(null);
  const [error, setError] = useState(null);
  const [stamp, setStamp] = useState(0);

  // A plain <img src> would be served from cache forever; the counter forces
  // each request to reach the recorder.
  useEffect(() => {
    let alive = true;
    let timer;

    const tick = () => {
      if (!alive) return;
      // Only fetch while the tablet is actually showing this — otherwise the
      // dashboard hammers the recorder all day for a tab nobody is watching.
      if (document.visibilityState === "visible") setStamp((n) => n + 1);
      timer = setTimeout(tick, REFRESH_MS);
    };
    timer = setTimeout(tick, REFRESH_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    setSrc(`/api/camera/${camera}?t=${stamp}`);
  }, [camera, stamp]);

  return (
    <button
      onClick={onOpen}
      aria-label={big ? `Back to all cameras from ${name}` : `Open ${name}`}
      className="relative overflow-hidden rounded-3xl bg-inverse block w-full h-full text-left active:scale-[0.99] transition"
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          onError={() => setError("No signal")}
          onLoad={() => setError(null)}
          className={`absolute inset-0 w-full h-full ${big ? "object-contain" : "object-cover"}`}
        />
      )}

      {error && (
        <span className="absolute inset-0 flex items-center justify-center text-on-inverse/70 font-600 text-xl">
          {error}
        </span>
      )}

      <span className="absolute left-0 bottom-0 right-0 bg-gradient-to-t from-inverse/90 to-transparent px-5 pt-8 pb-4">
        <span className="text-on-inverse font-700 text-xl">{name}</span>
      </span>
    </button>
  );
}

export default function CamerasTab() {
  const [state, setState] = useState({ status: "loading" });
  const [focused, setFocused] = useState(null);
  const idleRef = useRef(null);

  useEffect(() => {
    fetchJson("/api/camera")
      .then((d) =>
        d.enabled === false
          ? setState({ status: "unconfigured" })
          : setState({ status: "ready", cameras: d.cameras, device: d.device, error: d.error })
      )
      .catch((e) => setState({ status: "error", error: e.message }));
  }, []);

  // Any touch resets the idle timer; when it expires we drop back to the grid.
  const poke = useCallback(() => {
    if (idleRef.current) clearTimeout(idleRef.current);
    idleRef.current = setTimeout(() => setFocused(null), IDLE_MS);
  }, []);

  useEffect(() => {
    poke();
    return () => idleRef.current && clearTimeout(idleRef.current);
  }, [poke, focused]);

  if (state.status === "loading") {
    return <p className="text-2xl text-muted pt-8">Connecting to the recorder…</p>;
  }

  if (state.status === "unconfigured") {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-raised p-8">
        <p className="text-2xl font-700 text-fg">Not connected yet</p>
        <p className="text-xl text-muted mt-2">
          Set NVR_HOST, NVR_USER, NVR_PASSWORD and NVR_CAMERAS in .env.local. Only works on the home network.
        </p>
      </div>
    );
  }

  if (state.status === "error" || state.error) {
    return (
      <div className="rounded-3xl border border-dashed border-line bg-raised p-8">
        <p className="text-2xl font-700 text-fg">Can&apos;t reach the recorder</p>
        <p className="text-xl text-muted mt-2">{state.error}</p>
        <p className="text-xl text-muted mt-2">
          Cameras only work on the home network. If it moved address, run node scripts/find-cams.mjs.
        </p>
      </div>
    );
  }

  const list = state.cameras || [];
  const shown = focused ? list.filter((c) => c.camera === focused) : list;

  if (list.length === 0) {
    return <p className="text-2xl text-muted pt-8">No cameras listed in NVR_CAMERAS.</p>;
  }

  // Four cameras as a 2×2 grid filling the screen; tap one for it alone, tap
  // it again (or the button) to go back.
  return (
    <div data-ui="converted" className="relative h-full" onPointerDown={poke}>
      <div className={`grid gap-4 h-full ${focused ? "" : "grid-cols-2 grid-rows-2"}`}>
        {shown.map((c) => (
          <Tile
            key={c.camera}
            camera={c.camera}
            name={c.name}
            big={Boolean(focused)}
            onOpen={() => setFocused(focused ? null : c.camera)}
          />
        ))}
      </div>
      {focused && (
        <button
          onClick={() => setFocused(null)}
          className="absolute top-4 left-4 h-16 px-6 rounded-2xl bg-surface text-fg text-xl font-700 shadow-tile active:scale-[0.97] transition"
        >
          ← All cameras
        </button>
      )}
    </div>
  );
}
