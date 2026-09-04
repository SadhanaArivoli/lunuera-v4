/**
 * Cinematic intro-video storyboard — representative sample proving the new
 * visual model: purpose-built floating compositions grouped under one
 * unified idea, not page fragments. Opening + two feature groups only,
 * per the current approval checkpoint.
 */
const DEMO_SCENES = [
  { id: "opening", duration: 11000, scene: () => DemoScenes.opening },
  {
    // Duration is the scene's own internal sequence length (measured, not
    // guessed) plus a small buffer — NOT rounded up generously. A duration
    // longer than the content left an 18s dead gap (spinning record, no
    // further motion or caption) before the scene-crossfade finally
    // advanced, which is what read as the demo "getting stuck." Every
    // beat's sleep/travel/holdAfter is summed by hand when this changes;
    // see the scene file's comments if the sequence is edited again.
    id: "find-what-helps",
    duration: 32500,
    scene: () => DemoScenes.findWhatHelps,
    section: { eyebrow: "SUPPORT", feature: "Find what helps" },
  },
  {
    id: "reflect",
    duration: 34500, // measured ~33.7s internal sequence + buffer, same reasoning as above
    scene: () => DemoScenes.reflect,
    section: { eyebrow: "REFLECT", feature: "Reflect in your own way" },
  },
  {
    id: "my-luneura",
    duration: 14500,
    scene: () => DemoScenes.myLuneura,
    section: { eyebrow: "MY LUNEURA", feature: "Everything, kept" },
  },
];

const DEMO_TOTAL_MS = DEMO_SCENES.reduce((sum, s) => sum + s.duration, 0);
