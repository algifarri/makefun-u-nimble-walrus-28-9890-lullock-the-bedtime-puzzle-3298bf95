// The breathing cue that closes the session: four slow breaths, in for four seconds and out
// for six, a circle that grows as you breathe in and shrinks as you breathe out, then good
// night. Nothing to win here either — only breaths to count.
import { BREATH } from './config.js';

export function createBreathing() {
  return {
    /** Seconds since the cue began, counting the quiet pause before the first breath. */
    elapsed: 0,
    /** Breaths finished so far. */
    breathsDone: 0,
    /** True once the last breath has been breathed out. */
    finished: false,
  };
}

/** Seconds one full breath takes. */
export function breathCycleSeconds() {
  return BREATH.inSeconds + BREATH.outSeconds;
}

/** Which breath we are on (0-based), and how far through it, from the cue's elapsed time. */
export function breathPhase(breathing) {
  const into = Math.max(0, breathing.elapsed - BREATH.settlePauseSeconds);
  const cycle = breathCycleSeconds();
  const breathIndex = Math.floor(into / cycle);
  const within = into - breathIndex * cycle;
  const breathingIn = within < BREATH.inSeconds;
  const phase = breathingIn ? within / BREATH.inSeconds : (within - BREATH.inSeconds) / BREATH.outSeconds;
  return { breathIndex, breathingIn, phase };
}

/** The circle's radius right now: it grows with the in-breath, shrinks with the out-breath. */
export function breathCircleRadius(breathing) {
  const { breathingIn, phase } = breathPhase(breathing);
  const eased = breathingIn
    ? 0.5 - 0.5 * Math.cos(phase * Math.PI)
    : 0.5 + 0.5 * Math.cos(phase * Math.PI);
  return BREATH.minCircleRadius + (BREATH.maxCircleRadius - BREATH.minCircleRadius) * eased;
}

/** The words under the circle: in, or out, following the breath. */
export function breathWords(breathing) {
  if (breathing.elapsed < BREATH.settlePauseSeconds) return 'rest now…';
  const { breathingIn } = breathPhase(breathing);
  return breathingIn ? 'breathe in…' : 'breathe out…';
}

/** Advance the cue by `dt` seconds; returns true on the step it finishes. */
export function stepBreathing(breathing, dt) {
  if (breathing.finished) return true;
  breathing.elapsed += dt;
  const into = Math.max(0, breathing.elapsed - BREATH.settlePauseSeconds);
  breathing.breathsDone = Math.min(BREATH.breaths, Math.floor(into / breathCycleSeconds()));
  if (into >= BREATH.breaths * breathCycleSeconds()) {
    breathing.finished = true;
    return true;
  }
  return false;
}
