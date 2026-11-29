// Lullock — the puzzle itself: three slow rings around a sleeping moon.
// Each ring carries fragments of a crescent and scattered stars. Turning a
// ring brings its fragments home; when a ring sits close enough to home it
// settles, locks gently in place and never moves again. There is no wrong
// move: every turn brings the moon a little closer to whole.

import {
  RING_RADII,
  SEGMENTS_PER_RING,
  SETTLE_TOLERANCE,
  SETTLE_EASE,
} from './config.js';

// Where each ring starts, in radians, and where home is. The starts are
// fixed, not random, so every session opens the same gentle way.
const START_ANGLES = [-1.25, 1.9, -2.4];
const HOME_ANGLES = [0, 0, 0];

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

function angleDistance(a, b) {
  return Math.abs(wrapAngle(a - b));
}

export class MoonringPuzzle {
  constructor() {
    this.rings = RING_RADII.map((radius, i) => ({
      radius,
      angle: START_ANGLES[i],
      home: HOME_ANGLES[i],
      settled: false,
      settling: 0,
    }));
    this.selected = 1;
    this.settledCount = 0;
  }

  ringCount() {
    return this.rings.length;
  }

  isComplete() {
    return this.settledCount >= this.rings.length;
  }

  // 0 when nothing rests, 1 when the moon is whole. Unsettled rings add a
  // little for how close they sit to home, so the dimming is continuous.
  progress() {
    let total = this.settledCount;
    for (const ring of this.rings) {
      if (ring.settled) continue;
      const closeness = 1 - Math.min(1, angleDistance(ring.angle, ring.home) / Math.PI);
      total += closeness * 0.25;
    }
    return Math.min(1, total / this.rings.length);
  }

  selectRing(index) {
    if (index < 0 || index >= this.rings.length) return;
    const ring = this.rings[index];
    if (!ring.settled) this.selected = index;
  }

  cycleSelection() {
    for (let step = 1; step <= this.rings.length; step += 1) {
      const next = (this.selected + step) % this.rings.length;
      if (!this.rings[next].settled) {
        this.selected = next;
        return;
      }
    }
  }

  // Turn the selected ring by a small step. Settled rings do not move.
  turnSelected(delta) {
    const ring = this.rings[this.selected];
    if (!ring || ring.settled) return;
    ring.angle = wrapAngle(ring.angle + delta);
    this.checkSettle(ring);
  }

  // Turn a ring by an absolute pointer angle: the ring follows the hand.
  turnRingTo(index, pointerAngle) {
    const ring = this.rings[index];
    if (!ring || ring.settled) return;
    ring.angle = wrapAngle(pointerAngle);
    this.checkSettle(ring);
  }

  checkSettle(ring) {
    if (ring.settled) return;
    if (angleDistance(ring.angle, ring.home) <= SETTLE_TOLERANCE) {
      ring.settled = true;
      ring.settling = 1;
      ring.angle = ring.home;
      this.settledCount += 1;
      if (this.selected === this.rings.indexOf(ring)) this.cycleSelection();
    }
  }

  // Eases a just-settled ring into place and fades its settling glow.
  update(dt) {
    for (const ring of this.rings) {
      if (ring.settling > 0) {
        ring.angle += wrapAngle(ring.home - ring.angle) * SETTLE_EASE;
        ring.settling = Math.max(0, ring.settling - dt * 0.5);
      }
    }
  }

  // Which ring, if any, lies under a point on the canvas.
  ringAt(x, y, centerX, centerY) {
    const dx = x - centerX;
    const dy = y - centerY;
    const dist = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    this.rings.forEach((ring, i) => {
      const gap = Math.abs(dist - ring.radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = i;
      }
    });
    return bestGap <= 26 ? best : -1;
  }

  pointerAngle(x, y, centerX, centerY) {
    return Math.atan2(y - centerY, x - centerX);
  }

  // The fragment each segment of a ring carries: a piece of crescent on
  // some segments, a star on others, so the finished moon reads at a glance.
  segmentKind(ringIndex, segmentIndex) {
    const crescent = [0, 1, 7];
    if (crescent.includes(segmentIndex)) return 'crescent';
    return (segmentIndex + ringIndex) % 3 === 0 ? 'star' : 'dot';
  }
}
