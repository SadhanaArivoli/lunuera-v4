/**
 * Heartbeat for the demo's master clock, running on a dedicated worker
 * thread rather than the main thread. Chrome (and other browsers) throttle
 * or fully suspend a page's own setTimeout/setInterval/requestAnimationFrame
 * once it lacks real OS focus for roughly a minute — confirmed during Stage
 * A testing, where the demo clock silently froze after ~60-75s in an
 * automated/non-OS-focused tab even though no error was thrown. A dedicated
 * worker's timers are not tied to its page's visibility/focus state, so
 * this keeps the demo deterministic and unattended-recording-safe
 * regardless of whether the browser window is actually focused.
 *
 * This file only ever posts a "tick" message on an interval — it holds no
 * demo state and makes no decisions; demo-director.js's tick() remains the
 * single source of truth for elapsed time, scenes, and actions.
 */
let intervalId = null;

self.onmessage = (event) => {
  if (event.data === "start") {
    if (intervalId !== null) return;
    intervalId = setInterval(() => self.postMessage("tick"), 40);
  } else if (event.data === "stop") {
    if (intervalId !== null) clearInterval(intervalId);
    intervalId = null;
  }
};
