// Lullock — input: pointer drag on the ring, arrow keys to nudge it, and
// the buttons the screens offer. Dragging is 1:1 with the pointer's angle
// around the ring's centre, so the ring follows the hand; the puzzle caps
// the speed, so even a quick hand can only turn it gently.
import { RING_CX, RING_CY, RING_OUTER } from './config.js';
import { dragRing, grabRing, releaseRing } from './puzzle.js';

/** The pointer's angle around the ring's centre, from a mouse event. */
export function pointerAngle(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  return Math.atan2(y - RING_CY, x - RING_CX);
}

/** How far the pointer is from the ring's centre, in canvas pixels. */
export function pointerRadius(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  return Math.hypot(x - RING_CX, y - RING_CY);
}

/** True when the pointer is on the ring (between its inner and outer edge). */
export function onRing(event, canvas) {
  const r = pointerRadius(event, canvas);
  return r > RING_OUTER * 0.45 && r < RING_OUTER * 1.08;
}

/**
 * Wire the canvas and keyboard to the game. `game` carries the puzzle,
 * the sound and the callbacks main.js provides (begin, restart, toggle).
 */
export function bindInput(canvas, game) {
  const { puzzle } = game;
  let lastTime = 0;

  canvas.addEventListener('pointerdown', (event) => {
    game.onGesture();
    if (puzzle.phase === 'title' || puzzle.phase === 'done') {
      game.onScreenTap(event, canvas);
      return;
    }
    if (puzzle.phase === 'play' && onRing(event, canvas)) {
      grabRing(puzzle, pointerAngle(event, canvas));
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!puzzle.dragging) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    dragRing(puzzle, pointerAngle(event, canvas), dt);
  });

  canvas.addEventListener('pointerup', () => {
    releaseRing(puzzle);
  });

  canvas.addEventListener('pointercancel', () => {
    releaseRing(puzzle);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      game.onGesture();
      puzzle.keys.left = event.key === 'ArrowLeft';
      puzzle.keys.right = event.key === 'ArrowRight';
      if (puzzle.phase === 'title') game.onBegin();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      game.onGesture();
      if (puzzle.phase === 'title') game.onBegin();
      else if (puzzle.phase === 'done') game.onRestart();
    } else if (event.key === 'm' || event.key === 'M') {
      game.onToggleSound();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft') puzzle.keys.left = false;
    if (event.key === 'ArrowRight') puzzle.keys.right = false;
  });
}
