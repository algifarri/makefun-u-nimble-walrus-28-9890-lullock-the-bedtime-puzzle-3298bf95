// The dimming: the night darkens only as fast as the puzzle settles, easing slowly toward
// the level the puzzle's progress asks for, so the light never jumps.
import { DIM } from './config.js';

/** The dim level the puzzle's progress asks for right now. */
export function dimTargetFor(progress, breathing) {
  if (breathing) return DIM.settled;
  return DIM.start + (DIM.settled - DIM.start) * progress;
}

/** Ease the current dim level toward its target; returns the new level. */
export function easeDimLevel(current, target, dt) {
  const rate = 1 - Math.exp(-DIM.followRate * dt * 4);
  return current + (target - current) * rate;
}
