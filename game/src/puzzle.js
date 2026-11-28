// The puzzle: three rings turn around the moon, each carrying one star. A ring settles when
// its star rests in the notch at the top. Nothing here scores, times or fails the player:
// progress is only how close the stars are to rest, and it is what dims the night.
import { DIAL, NOTCH_ANGLE } from './config.js';

/** Shortest signed distance between two angles, in radians. */
export function angleDistance(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** One ring: its star's current angle, the angle the player is turning it toward, and rest. */
export function createRing(startAngle) {
  return {
    angle: startAngle,
    targetAngle: startAngle,
    settled: false,
    settleGlow: 0,
  };
}

/** The whole puzzle: three rings, scrambled at fixed seeded angles so every visit differs. */
export function createPuzzle(random) {
  const starts = [
    NOTCH_ANGLE + 2.1 + (random() - 0.5) * 0.4,
    NOTCH_ANGLE - 1.5 + (random() - 0.5) * 0.4,
    NOTCH_ANGLE + 0.9 + (random() - 0.5) * 0.4,
  ];
  return { rings: starts.map((angle) => createRing(angle)) };
}

/** How close one ring's star is to the notch: 1 at rest, 0 when a full turn away. */
export function ringCloseness(ring) {
  const distance = Math.abs(angleDistance(ring.angle, NOTCH_ANGLE));
  if (ring.settled) return 1;
  return Math.max(0, 1 - distance / DIAL.nearDistance);
}

/** How settled the whole puzzle is: the mean closeness of its three rings. */
export function puzzleProgress(puzzle) {
  let sum = 0;
  for (const ring of puzzle.rings) sum += ringCloseness(ring);
  return sum / puzzle.rings.length;
}

/** True once every ring has settled. */
export function puzzleComplete(puzzle) {
  return puzzle.rings.every((ring) => ring.settled);
}

/**
 * Turn one ring toward its target at the gentle pace, then let it settle softly when its
 * star reaches the notch. Returns true on the step a ring settles.
 */
export function stepRing(ring, dt) {
  if (ring.settled) {
    ring.settleGlow = Math.min(1, ring.settleGlow + dt * 0.8);
    return false;
  }
  const gap = angleDistance(ring.targetAngle, ring.angle);
  const maxStep = DIAL.maxTurnSpeed * dt;
  const step = Math.max(-maxStep, Math.min(maxStep, gap));
  ring.angle += step;
  if (Math.abs(angleDistance(ring.angle, NOTCH_ANGLE)) <= DIAL.settleTolerance) {
    ring.angle = NOTCH_ANGLE;
    ring.targetAngle = NOTCH_ANGLE;
    ring.settled = true;
    ring.settleGlow = 0.2;
    return true;
  }
  return false;
}

/** Turn a ring's target by `delta` radians (dragging, or a held arrow key). */
export function turnRingTarget(ring, delta) {
  if (ring.settled) return;
  ring.targetAngle += delta;
}

/** Put every ring back to its scrambled start, for a fresh night. */
export function resetPuzzle(puzzle, random) {
  const fresh = createPuzzle(random);
  puzzle.rings = fresh.rings;
}
