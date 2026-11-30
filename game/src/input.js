// Keyboard and pointer input. Arrow keys move the chosen piece; R, Space or Enter turns it;
// a click turns the piece it lands on. One-shot presses are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_ROTATE = 1;

const ROTATE_KEYS = new Set(['KeyR', 'Space', 'Enter']);
const MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS']);

export function createInput(target, hooks) {
  let actions = 0;
  let moveX = 0;
  let moveY = 0;

  window.addEventListener('keydown', (event) => {
    if (MOVE_KEYS.has(event.code)) {
      if (event.repeat) return;
      if (event.code === 'ArrowLeft' || event.code === 'KeyA') moveX -= 1;
      else if (event.code === 'ArrowRight' || event.code === 'KeyD') moveX += 1;
      else if (event.code === 'ArrowUp' || event.code === 'KeyW') moveY -= 1;
      else if (event.code === 'ArrowDown' || event.code === 'KeyS') moveY += 1;
      event.preventDefault();
    } else if (ROTATE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ROTATE;
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup: the move queue is taken each
  // frame, so a stale direction cannot linger.
  window.addEventListener('blur', () => {
    moveX = 0;
    moveY = 0;
  });
  target.addEventListener('pointerdown', (event) => {
    const point = hooks.toField(event.clientX, event.clientY);
    hooks.onPick(point.x, point.y);
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The arrow-key steps since the last call, as { dx, dy }. */
    takeMove() {
      const taken = { dx: moveX, dy: moveY };
      moveX = 0;
      moveY = 0;
      return taken;
    },
  };
}
