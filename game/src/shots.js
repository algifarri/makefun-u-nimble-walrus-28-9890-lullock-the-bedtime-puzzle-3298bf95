// The screenshot scenes behind ?shot=start|dimmed|breathing. Each one sets the real world to
// the state a session is in at that moment — the opening title, two rings settled with the
// third nearly there and the night half dimmed, and the closing breathing cue mid-breath —
// so the frame is what a real session looks like, and the same seed always gives the same one.
import { BREATH, DIM, NOTCH_ANGLE } from './config.js';
import { breathCycleSeconds } from './breathing.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  if (name === 'dimmed') {
    // Two stars at rest, the third close, the night already half dimmed.
    world.puzzle.rings[0].angle = NOTCH_ANGLE;
    world.puzzle.rings[0].targetAngle = NOTCH_ANGLE;
    world.puzzle.rings[0].settled = true;
    world.puzzle.rings[0].settleGlow = 1;
    world.puzzle.rings[1].angle = NOTCH_ANGLE;
    world.puzzle.rings[1].targetAngle = NOTCH_ANGLE;
    world.puzzle.rings[1].settled = true;
    world.puzzle.rings[1].settleGlow = 1;
    world.puzzle.rings[2].angle = NOTCH_ANGLE + 0.55;
    world.puzzle.rings[2].targetAngle = NOTCH_ANGLE + 0.55;
    world.dim = 0.5;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breathing') {
    // Every star at rest, the night at its darkest, mid-way through the second breath.
    for (const ring of world.puzzle.rings) {
      ring.angle = NOTCH_ANGLE;
      ring.targetAngle = NOTCH_ANGLE;
      ring.settled = true;
      ring.settleGlow = 1;
    }
    world.dim = DIM.settled;
    world.breathing.elapsed =
      BREATH.settlePauseSeconds + breathCycleSeconds() + BREATH.inSeconds * 0.5;
    world.breathing.breathsDone = 1;
    return { screen: SCREEN_BREATHING };
  }
  // Any other name is the opening: the title over the fresh, still-bright night.
  world.dim = DIM.start;
  return { screen: SCREEN_TITLE };
}
