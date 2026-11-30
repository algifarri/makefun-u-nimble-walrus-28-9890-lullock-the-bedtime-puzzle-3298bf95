// The dimming: as pieces settle, the room darkens and the sound fades, both smoothly and
// both from the same progress, so light and quiet arrive together and never jump. Stars do
// the opposite — they brighten as the room darkens, so the board stays readable at the end.

import { DIM_MAX, SOUND_FADE } from './config.js';

/** Smoothstep: 0 at 0, 1 at 1, gentle at both ends, never a sudden jump. */
export function smoothstep(t) {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/** How much darkness to lay over the scene, 0 (bright start) to DIM_MAX (settled night). */
export function dimLevel(progress) {
  return DIM_MAX * smoothstep(progress);
}

/** How loud the sound stays, 1 at the start fading toward 1 - SOUND_FADE at the end. */
export function soundLevel(progress) {
  return 1 - SOUND_FADE * smoothstep(progress);
}

/** How bright the stars shine, faint at the start, clear once the room has dimmed. */
export function starLevel(progress) {
  return 0.35 + 0.65 * smoothstep(progress);
}
