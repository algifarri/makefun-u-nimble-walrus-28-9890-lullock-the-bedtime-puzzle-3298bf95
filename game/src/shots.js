// The screenshot scenes behind ?shot=start|play|late|end. Each one stages the real game at
// a different point of the night — the same seed always gives the same frame — so the cover
// shows the puzzle bright at its start, the middle shows it dimmed and quieted, and the last
// shows the closing breathing cue.

import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene (start, play, late or end; any other name is start) and
 * return the screen to draw and the selected piece to show.
 */
export function stageShot(name, world, breathing) {
  world.puzzle.reset();
  if (name === 'play') {
    world.puzzle.settleUpTo(6);
    const next = world.puzzle.state.tiles[6];
    return { screen: SCREEN_PLAY, selection: { col: next.col, row: next.row } };
  }
  if (name === 'late') {
    world.puzzle.settleUpTo(8);
    const next = world.puzzle.state.tiles[8];
    return { screen: SCREEN_PLAY, selection: { col: next.col, row: next.row } };
  }
  if (name === 'end') {
    world.puzzle.settleUpTo(9);
    breathing.seek(BREATH_INTO_SECOND);
    return { screen: SCREEN_BREATHING, selection: null };
  }
  return { screen: SCREEN_TITLE, selection: null };
}

/** Seconds into the breathing cue the end scene sits: the second breath, nearly full in. */
const BREATH_INTO_SECOND = 13.5;
