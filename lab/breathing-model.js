// Breathing Orb: timing maths only (no DOM). There is no holding, counting or target pattern: just a
// gentle in/out cycle at a pace the person chooses, which they can stop at any time.
export const PACE = { min: 3, max: 8, step: 0.5, def: 4 };
export const SCALE = { small: 0.74, large: 1.12 };

export const clampPace = v => {
  const n = Number(v);
  if (!Number.isFinite(n)) return PACE.def;
  return Math.min(PACE.max, Math.max(PACE.min, Math.round(n / PACE.step) * PACE.step));
};

/** Which half of the breath we're in at `elapsed` seconds, and how far through it (0..1). */
export function phaseAt(elapsed, pace) {
  const p = clampPace(pace);
  const e = Math.max(0, elapsed);
  const inCycle = e % (p * 2);
  return inCycle < p ? { phase: "in", t: inCycle / p, until: p - inCycle } : { phase: "out", t: (inCycle - p) / p, until: p * 2 - inCycle };
}
const smooth = t => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;

/** Orb scale: eases from small to large on the way in and back on the way out. */
export function orbScale(phase, t) {
  const k = smooth(t);
  return phase === "in" ? SCALE.small + (SCALE.large - SCALE.small) * k : SCALE.large - (SCALE.large - SCALE.small) * k;
}
export const paceLabel = p => `${clampPace(p)} seconds in, ${clampPace(p)} seconds out`;
export const cueText = phase => (phase === "in" ? "Breathe in" : "Breathe out");
