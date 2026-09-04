/**
 * Cinematic intro-video director — deterministic master clock, scene
 * mount/crossfade lifecycle, and the persistent cursor/caption/section-label
 * layer that scenes command. Nothing in here renders any V4 UI itself;
 * scenes/*.js own that, either by staging a real, isolated app fragment
 * (see fragment-runner.js) or by composing V4's own tokens by hand.
 *
 * Architecture: OG Luneura's scene-component model (one module per scene,
 * a shared director context, blur/scale crossfade, staggered entrances)
 * upgraded with engineering lessons from this session's Neuravian-style
 * build: a single deterministic elapsed-ms clock (not independent
 * per-scene durations racing each other) so pause/seek/restart are
 * consistent, and — confirmed necessary during Stage A testing — a
 * dedicated Worker heartbeat instead of requestAnimationFrame or a
 * main-thread setTimeout/setInterval, both of which are throttled or
 * fully suspended once a page lacks real OS focus (verified: even a
 * plain setTimeout-driven clock silently froze after ~60-75s in an
 * automated/non-focused tab).
 *
 * Seeking is scene-granular, not moment-granular: each scene owns its own
 * internal choreography via plain setTimeout chains once mounted (matching
 * OG Luneura's actual approach) rather than a declarative elapsed-keyed
 * action array, so there is no way to "fast forward" into the middle of a
 * scene's animation — seeking into a scene's time range remounts it fresh
 * from its own beginning. Same for pause: it stops scene *advancement*,
 * not an already-running scene's own internal animation, matching OG's
 * real behavior rather than a hypothetical fully-pausable one.
 */
(function () {
  "use strict";

  const DEBUG = new URLSearchParams(window.location.search).has("debug");
  const log = (...args) => { if (DEBUG) console.log("[demo]", ...args); };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  const scenesEl = document.getElementById("demo-scenes");
  const cursorEl = document.getElementById("demo-cursor");
  const captionEl = document.getElementById("demo-caption");
  const captionEyebrow = captionEl.querySelector(".demo-caption-eyebrow");
  const captionTitle = captionEl.querySelector(".demo-caption-title");
  const captionDetail = captionEl.querySelector(".demo-caption-detail");
  const sectionEl = document.getElementById("demo-section-label");
  const sectionEyebrow = sectionEl.querySelector(".demo-section-eyebrow");
  const sectionFeature = sectionEl.querySelector(".demo-section-feature");
  const playPauseBtn = document.getElementById("demo-play-pause");
  const restartBtn = document.getElementById("demo-restart");
  const timeEl = document.getElementById("demo-time");
  const seekEl = document.getElementById("demo-seek");
  const sceneCounterEl = document.getElementById("demo-scene-counter");
  const devLabel = document.getElementById("demo-dev-label");

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  // ---- persistent cursor / caption / section-label API, shared with every scene ----
  function moveCursor(xPercent, yPercent) {
    cursorEl.style.left = `${xPercent}%`;
    cursorEl.style.top = `${yPercent}%`;
    cursorEl.classList.remove("is-hidden");
  }
  function hideCursor() { cursorEl.classList.add("is-hidden"); }
  function clickCursor() {
    cursorEl.classList.add("is-pressed");
    setTimeout(() => cursorEl.classList.remove("is-pressed"), 220);
  }
  function setCaption({ eyebrow = "", title = "", detail = "" } = {}) {
    captionEyebrow.textContent = eyebrow;
    captionTitle.textContent = title;
    captionDetail.textContent = detail;
    captionEl.classList.toggle("is-visible", !!(eyebrow || title || detail));
  }
  function clearCaption() { captionEl.classList.remove("is-visible"); }

  let sectionHideTimer = 0;
  function showSectionLabel(eyebrow, feature, holdMs = 3200) {
    sectionEyebrow.textContent = eyebrow;
    sectionFeature.textContent = feature;
    sectionEl.classList.add("is-visible");
    clearTimeout(sectionHideTimer);
    sectionHideTimer = setTimeout(() => sectionEl.classList.remove("is-visible"), holdMs);
  }
  function hideSectionLabel() { clearTimeout(sectionHideTimer); sectionEl.classList.remove("is-visible"); }

  const director = { moveCursor, hideCursor, clickCursor, setCaption, clearCaption, reducedMotion };

  // ---- scene mount / crossfade lifecycle ----
  const CROSSFADE_MS = 1100;
  let sceneEntries = []; // { key, node, cleanup }
  // Each mount's cleanup timer used to close over its OWN sceneKey and
  // protect only that key when it fired — fine when mounts are spaced out
  // (normal playback), but rapid seeking (e.g. dragging the scrub bar, or
  // several debug seekTo() calls in a row) can land two mounts within the
  // same 1100ms crossfade window. When that happened, the OLDER mount's
  // timer would fire second-to-none-the-wiser and delete the NEWER scene's
  // node (its key didn't match), leaving the newer scene's own timer to
  // then find nothing matching ITS key either and wipe the stage entirely
  // — reproduced directly via window.__demoDirector during testing.
  // Tracking the single latest key and having every cleanup check against
  // *that* (not its own stale closure) fixes it: only ever the true
  // current scene is protected, no matter how many mounts raced.
  let latestSceneKey = null;

  function mountScene(sceneDef, sceneKey) {
    clearCaption();
    const node = document.createElement("div");
    node.className = "demo-scene";
    scenesEl.appendChild(node);
    let cleanup = () => {};
    try {
      cleanup = sceneDef.scene().mount(node, director) || cleanup;
    } catch (err) {
      console.error("[demo] scene mount threw:", sceneDef.id, err);
    }
    sceneEntries.push({ key: sceneKey, node, cleanup });
    latestSceneKey = sceneKey;

    // The outgoing scene(s) never had their own is-active removed — they
    // just sat fully opaque and sharp underneath while the new scene faded
    // in on top, then got silently deleted once CROSSFADE_MS hit. That's
    // why it read as "the new scene appears before the old one disappears"
    // rather than a real dissolve: the old one was never disappearing at
    // all. Removing is-active here fades every other still-mounted scene
    // out (opacity 1->0) on the same transition, concurrently with the new
    // scene fading in, so both halves of the crossfade actually happen.
    sceneEntries.forEach((entry) => {
      if (entry.key !== sceneKey) entry.node.classList.remove("is-active");
    });

    // Same race as the scene's own heading had (see scenes/*.js comments):
    // showSectionLabel() used to fire synchronously here, starting the
    // section label's own opacity/transform transition at the exact same
    // instant as mount — before the outer scene-crossfade even gets its
    // .is-active class 20ms later. Delayed to match everything else's
    // 450ms head start instead of competing with it.
    hideSectionLabel();
    if (sceneDef.section) {
      setTimeout(() => showSectionLabel(sceneDef.section.eyebrow, sceneDef.section.feature), 450);
    }

    // One-off delay so the browser paints the pre-active (opacity:0) state
    // before switching to active — mounting with the class already applied
    // gives the browser no prior state to transition *from*.
    setTimeout(() => node.classList.add("is-active"), 20);

    setTimeout(() => {
      sceneEntries = sceneEntries.filter((entry) => {
        if (entry.key === latestSceneKey) return true;
        try { entry.cleanup(); } catch (err) { console.error("[demo] scene cleanup threw:", err); }
        entry.node.remove();
        return false;
      });
    }, CROSSFADE_MS);
  }

  // ---- master clock (Worker-driven — see file header) ----
  const clockWorker = new Worker("demo-clock-worker.js");
  clockWorker.onmessage = (event) => { if (event.data === "tick") tick(performance.now()); };
  const scheduleTick = () => clockWorker.postMessage("start");
  const stopTick = () => clockWorker.postMessage("stop");

  let elapsed = 0;
  let playing = false;
  let startedAt = performance.now();
  let pausedAt = 0;
  let currentSceneIndex = -1;
  let playToken = 0;

  function sceneAt(elapsedMs) {
    let cursor = 0;
    for (let i = 0; i < DEMO_SCENES.length; i += 1) {
      const end = cursor + DEMO_SCENES[i].duration;
      if (elapsedMs < end) return { index: i, sceneElapsed: elapsedMs - cursor };
      cursor = end;
    }
    const last = DEMO_SCENES.length - 1;
    return { index: last, sceneElapsed: DEMO_SCENES[last].duration };
  }

  function applySceneChange() {
    const { index } = sceneAt(elapsed);
    if (index === currentSceneIndex) return;
    currentSceneIndex = index;
    const def = DEMO_SCENES[index];
    sceneCounterEl.textContent = `${index + 1} / ${DEMO_SCENES.length}`;
    devLabel.textContent = def.id;
    log("scene ->", def.id);
    mountScene(def, `${def.id}-${playToken}`);
  }

  function render() {
    applySceneChange();
    timeEl.textContent = `${fmt(elapsed)} / ${fmt(DEMO_TOTAL_MS)}`;
    seekEl.value = String(Math.round(elapsed));
  }

  function tick(now) {
    try {
      if (!playing) return;
      const next = pausedAt + (now - startedAt);
      if (next >= DEMO_TOTAL_MS) {
        elapsed = DEMO_TOTAL_MS;
        render();
        log("loop: reached end, restarting");
        restart();
        return;
      }
      elapsed = next;
      render();
    } catch (err) {
      console.error("[demo] tick() threw — continuing clock", err);
    }
  }

  function setPlaying(next) {
    if (next === playing) return;
    if (next) startedAt = performance.now();
    else { pausedAt = elapsed; stopTick(); }
    playing = next;
    playPauseBtn.textContent = playing ? "⏸" : "▶";
    playPauseBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    if (playing) scheduleTick();
  }

  function seekTo(ms) {
    pausedAt = clamp(ms, 0, DEMO_TOTAL_MS);
    startedAt = performance.now();
    elapsed = pausedAt;
    render();
  }

  function restart() {
    playToken += 1;
    pausedAt = 0;
    startedAt = performance.now();
    elapsed = 0;
    currentSceneIndex = -1; // force a remount of scene 0 even though its index is unchanged
    playing = true;
    playPauseBtn.textContent = "⏸";
    playPauseBtn.setAttribute("aria-label", "Pause");
    render();
    scheduleTick();
  }

  // ---- controls ----
  playPauseBtn.addEventListener("click", () => setPlaying(!playing));
  restartBtn.addEventListener("click", restart);
  seekEl.max = String(DEMO_TOTAL_MS);
  seekEl.addEventListener("input", (e) => seekTo(Number(e.target.value)));

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); setPlaying(!playing); }
    if (e.code === "ArrowRight") seekTo(elapsed + 5000);
    if (e.code === "ArrowLeft") seekTo(elapsed - 5000);
  });

  let pausedByVisibility = false;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (playing) {
        pausedAt = elapsed; playing = false; stopTick(); pausedByVisibility = true;
        playPauseBtn.textContent = "▶"; playPauseBtn.setAttribute("aria-label", "Play");
      }
    } else if (pausedByVisibility) {
      pausedByVisibility = false;
      setPlaying(true);
    }
  });

  // ---- boot ----
  render();
  setPlaying(true);

  window.__demoDirector = {
    seekTo, restart, setPlaying,
    get elapsed() { return elapsed; },
    get playing() { return playing; },
    get scene() { return DEMO_SCENES[currentSceneIndex]?.id; },
  };
})();
