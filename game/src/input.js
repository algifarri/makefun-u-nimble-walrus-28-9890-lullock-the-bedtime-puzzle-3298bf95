// Input: the mouse drags a ring around the moon, the arrow keys turn the chosen ring, and
// any key or click begins the night. Dragging turns the ring's target; the puzzle eases the
// ring itself toward it at its gentle pace, so a fast flick never whips the ring around.
import { DIAL, FIELD } from './config.js';
import { angleDistance } from './puzzle.js';

export const ACTION_BEGIN = 1;
export const ACTION_NEXT_RING = 2;
export const ACTION_PREV_RING = 4;
export const ACTION_RESTART = 8;

/** How close, in logical pixels, a pointer must land to a ring to grab it. */
const GRAB_DISTANCE = 36;

export function createInput(canvas) {
  let queuedActions = 0;
  let pendingDelta = 0;
  let dragging = false;
  let lastPointerAngle = 0;
  let activeRing = -1;
  const heldKeys = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function nearestRing(x, y) {
    const distance = Math.hypot(x - DIAL.x, y - DIAL.y);
    let best = -1;
    let bestGap = GRAB_DISTANCE;
    DIAL.radii.forEach((radius, index) => {
      const gap = Math.abs(distance - radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    });
    return best;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    activeRing = nearestRing(point.x, point.y);
    if (activeRing !== -1) {
      dragging = true;
      lastPointerAngle = Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
      canvas.setPointerCapture(event.pointerId);
    }
    queuedActions |= ACTION_BEGIN;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const point = toLogical(event);
    const angle = Math.atan2(point.y - DIAL.y, point.x - DIAL.x);
    pendingDelta += angleDistance(angle, lastPointerAngle);
    lastPointerAngle = angle;
  });

  function endDrag() {
    dragging = false;
    activeRing = -1;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      heldKeys.add(event.key);
      event.preventDefault();
    } else if (event.key === 'ArrowDown' || event.key === 'Tab') {
      queuedActions |= ACTION_NEXT_RING;
      event.preventDefault();
    } else if (event.key === 'ArrowUp') {
      queuedActions |= ACTION_PREV_RING;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      queuedActions |= ACTION_RESTART;
    } else {
      queuedActions |= ACTION_BEGIN;
    }
  });
  window.addEventListener('keyup', (event) => {
    heldKeys.delete(event.key);
  });
  window.addEventListener('blur', () => {
    heldKeys.clear();
    dragging = false;
    activeRing = -1;
  });

  return {
    /** Actions queued since the last call, as a bitmask (cleared on read). */
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    /** Radians the pointer dragged a ring since the last call (cleared on read). */
    takeDragDelta() {
      const delta = pendingDelta;
      pendingDelta = 0;
      return delta;
    },
    /** The ring the pointer is holding right now, or -1. */
    activeRing() {
      return activeRing;
    },
    /** -1, 0 or 1: which way the held arrow key turns the chosen ring. */
    heldTurnDirection() {
      if (heldKeys.has('ArrowLeft')) return -1;
      if (heldKeys.has('ArrowRight')) return 1;
      return 0;
    },
  };
}
