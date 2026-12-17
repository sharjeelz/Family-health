// Going back to Home when nobody has touched the screen for a while.
export const IDLE_MS = 2 * 60 * 1000;

// True while something must not be interrupted: a full-screen takeover (Azaan,
// SOS, video call — each marks its root with data-hold-home) or any audio or
// video element that is playing, such as a surah or a naat.
export function shouldHoldHome(doc) {
  if (!doc) return false;
  if (doc.querySelector("[data-hold-home]")) return true;
  return Array.from(doc.querySelectorAll("audio, video")).some((m) => !m.paused && !m.ended);
}

// One tick of the idle timer. While held, the clock keeps restarting, so the
// two minutes count from when the call or recitation ends, not from the last
// touch before it began.
export function idleTick({ now, lastTouch, held, onHome, ms = IDLE_MS }) {
  if (onHome || held) return { goHome: false, lastTouch: now };
  if (now - lastTouch >= ms) return { goHome: true, lastTouch: now };
  return { goHome: false, lastTouch };
}
