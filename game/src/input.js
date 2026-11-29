// Lullock — hands on the puzzle: pointer, keyboard and wheel.
// Dragging a ring turns it at the hand's own pace; arrow keys turn the
// chosen ring slowly; Tab moves the choice to the next resting ring. No
// input is ever fast: even a flick of the mouse turns the ring gently,
// because the session is a wind-down, not a race.

import { CENTER_X, CENTER_Y, KEY_TURN_SPEED, WHEEL_TURN_SPEED } from './config.js';

export class PuzzleInput {
  constructor(canvas, puzzle, callbacks) {
    this.canvas = canvas;
    this.puzzle = puzzle;
    this.callbacks = callbacks;
    this.dragging = null;
    this.lastPointerAngle = 0;
    this.keys = new Set();
    this.attach();
  }

  canvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  attach() {
    this.canvas.addEventListener('pointerdown', (event) => {
      const point = this.canvasPoint(event);
      const ring = this.puzzle.ringAt(point.x, point.y, CENTER_X, CENTER_Y);
      if (ring < 0) return;
      this.puzzle.selectRing(ring);
      this.dragging = ring;
      this.lastPointerAngle = this.puzzle.pointerAngle(point.x, point.y, CENTER_X, CENTER_Y);
      this.canvas.setPointerCapture(event.pointerId);
      this.callbacks.onFirstGesture();
    });

    this.canvas.addEventListener('pointermove', (event) => {
      if (this.dragging === null) return;
      const point = this.canvasPoint(event);
      const angle = this.puzzle.pointerAngle(point.x, point.y, CENTER_X, CENTER_Y);
      let delta = angle - this.lastPointerAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      // Even a quick hand turns the ring slowly: cap each move's step.
      delta = Math.max(-0.12, Math.min(0.12, delta));
      this.lastPointerAngle = angle;
      this.puzzle.turnRingTo(this.dragging, this.puzzle.rings[this.dragging].angle + delta);
      this.callbacks.onFirstGesture();
    });

    const endDrag = () => {
      this.dragging = null;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      const direction = event.deltaY > 0 ? 1 : -1;
      this.puzzle.turnSelected(direction * WHEEL_TURN_SPEED);
      this.callbacks.onFirstGesture();
    }, { passive: false });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        this.puzzle.cycleSelection();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.keys.add(event.key);
        this.callbacks.onFirstGesture();
      }
      if (event.key === 'Enter' && this.callbacks.onEnter) {
        this.callbacks.onEnter();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
  }

  // Called every frame: held arrow keys turn the chosen ring slowly.
  update(dt) {
    if (this.keys.has('ArrowLeft')) this.puzzle.turnSelected(-KEY_TURN_SPEED * dt);
    if (this.keys.has('ArrowRight')) this.puzzle.turnSelected(KEY_TURN_SPEED * dt);
  }
}
