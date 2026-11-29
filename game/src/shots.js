// Lullock — staged screenshot scenes behind ?shot=start|play|end, so the
// screenshots are real frames of the game itself, never a posed mock-up.
// Each scene builds a fresh puzzle and steps it forward deterministically
// from the fixed seed, then freezes: start is the bright title, play is
// mid-session with one verse settled and the room half-dimmed, end is the
// closing breathing cue in the deep dark.
import { BREATH_IN_SECONDS } from './config.js';
import { makeBreath } from './breath.js';
import { beginSession, makePuzzle, PHASE_BREATH } from './puzzle.js';

const SEED = 20261129;

/** Stage `name` and return the { puzzle, breath } the renderer should draw. */
export function stageShot(name) {
  const puzzle = makePuzzle(SEED);
  const breath = makeBreath();

  if (name === 'start') {
    return { puzzle, breath };
  }

  if (name === 'play') {
    // One verse settled by hand: the ring turned so the crescent rests
    // under the beam, then the second verse's hint is showing.
    beginSession(puzzle);
    puzzle.angle = -Math.PI / 2 - 5 * (Math.PI / 4);
    puzzle.velocity = 0;
    puzzle.settled = 1;
    puzzle.verseIndex = 1;
    puzzle.verseMessage = 'The eye-spot drifts. Follow it round, unhurried, to the light.';
    puzzle.messageTime = 1;
    puzzle.time = 40;
    return { puzzle, breath };
  }

  // end: the breathing cue, caught mid-breath-in on the second breath.
  beginSession(puzzle);
  puzzle.settled = 3;
  puzzle.phase = PHASE_BREATH;
  breath.breathNumber = 2;
  breath.phaseTime = BREATH_IN_SECONDS * 0.55;
  puzzle.time = 160;
  return { puzzle, breath };
}

/** The shot names shots.json may ask for. */
export const SHOT_NAMES = ['start', 'play', 'end'];
