// Input: the slowest possible controls.
// Arrow keys (or A and D) turn the ring one gentle way or the other; dragging across the
// canvas turns it by the drag, as slowly as the hand moves. Space or a click begins the night;
// R begins another one after rest. Nothing here is fast, and nothing is timed.

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;

export function createInput(canvas) {
  let direction = 0;
  let leftHeld = false;
  let rightHeld = false;
  let actions = 0;
  let dragging = false;
  let dragX = 0;
  let dragTurn = 0;

  function updateDirection() {
    direction = (rightHeld ? 1 : 0) - (leftHeld ? 1 : 0);
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      leftHeld = true;
      updateDirection();
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      rightHeld = true;
      updateDirection();
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      actions |= ACTION_RESTART;
    }
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      leftHeld = false;
      updateDirection();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      rightHeld = false;
      updateDirection();
    }
  }

  function onPointerDown(event) {
    dragging = true;
    dragX = event.clientX;
    actions |= ACTION_BEGIN;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    // A drag turns the ring by the hand's own movement, scaled down so a sweep stays slow.
    dragTurn += (event.clientX - dragX) * 0.0016;
    dragX = event.clientX;
  }

  function onPointerUp() {
    dragging = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  /** The turn direction held right now: -1, 0 or 1. */
  function turnDirection() {
    return direction;
  }

  /** The drag's accumulated turn since the last step, then cleared. */
  function takeDragTurn() {
    const taken = dragTurn;
    dragTurn = 0;
    return taken;
  }

  /** The actions pressed since the last read, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { turnDirection, takeDragTurn, takeActions };
}
