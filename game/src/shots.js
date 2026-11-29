// The screenshot scenes behind ?shot=start|play|late|end. Each one plays the real rules forward
// from a fresh world, steered by a simple autopilot that turns the ring toward the nearest
// unsettled mote's hollow, so every frame is what a short session really looks like and the same
// seed always gives the same frame. The four scenes are the session as it goes: the bright
// opening, the middle of the night, the last mote home, and the closing breathing cue.

import { STEP } from './config.js';
import { angleDifference } from './world.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_REST, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
/** How many seconds the title scene idles before its frame is taken. */
const START_SECONDS = 6;
/** The autopilot's turn: always the slow way, never faster than a player. */
const DIRECTIONS = [0, -1, 1];

/** The direction that brings the nearest unsettled mote closest to its hollow. */
function autopilot(world) {
  const state = world.state;
  let bestMote = null;
  let bestDistance = Infinity;
  for (const mote of state.motes) {
    if (mote.settled) continue;
    const distance = Math.abs(angleDifference(world.moteAngle(mote), mote.home));
    if (distance < bestDistance) {
      bestDistance = distance;
      bestMote = mote;
    }
  }
  if (bestMote === null) return 0;
  // angleDifference(mote, home) is home minus the mote's angle, so a positive gap closes
  // when the ring turns the positive way, and a negative gap the other way.
  const diff = angleDifference(world.moteAngle(bestMote), bestMote.home);
  return diff > 0.02 ? 1 : diff < -0.02 ? -1 : 0;
}

/** Step the world until `count` motes have settled, turning the ring as a player would. */
function settleCount(world, count) {
  let guard = 0;
  while (world.state.settledCount < count && guard < 600 / STEP) {
    world.step(SAMPLE, autopilot(world), 0);
    guard += 1;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over a fresh night. play: three motes home, the night half dimmed.
 * late: seven motes home, one drifting, the night nearly dark. end: the breathing cue,
 * caught mid-breath with the circle wide and the words "breathe in…" on it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.begin();
    settleCount(world, 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'late') {
    world.begin();
    settleCount(world, 7);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.begin();
    settleCount(world, 8);
    // Step into the second breath, mid in-breath, so the circle is wide and the cue reads.
    let guard = 0;
    while (!(world.state.breathIndex === 1 && world.state.breathPhase === 'in' && world.state.breathTime > 2) && guard < 600 / STEP) {
      world.step(SAMPLE, 0, 0);
      guard += 1;
    }
    return { screen: world.state.phase === 'rest' ? SCREEN_REST : SCREEN_BREATH };
  }
  for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) world.step(SAMPLE, 0, true);
  return { screen: SCREEN_TITLE };
}
