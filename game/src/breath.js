// Lullock — the closing breathing cue: three slow breaths, in for four
// seconds and out for six, then goodnight. The cue is the end of the
// session, not a challenge: the circle swells and shrinks, the words say
// when to breathe, and nothing is scored or timed against the player.
import { BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS } from './config.js';

export function makeBreath() {
  return {
    inSeconds: BREATH_IN_SECONDS,
    outSeconds: BREATH_OUT_SECONDS,
    total: BREATH_COUNT,
    breathNumber: 1,
    phaseTime: 0, // seconds into the current breath (in + out = one breath)
    done: false,
  };
}

/** Step the breathing cue one frame. Returns 'done' on the last breath. */
export function updateBreath(breath, dt) {
  breath.phaseTime += dt;
  const cycle = breath.inSeconds + breath.outSeconds;
  if (breath.phaseTime >= cycle) {
    breath.phaseTime -= cycle;
    breath.breathNumber += 1;
    if (breath.breathNumber > breath.total) {
      breath.done = true;
      return 'done';
    }
  }
  return null;
}

/** Reset the cue so the session can begin again from the title. */
export function resetBreath(breath) {
  breath.breathNumber = 1;
  breath.phaseTime = 0;
  breath.done = false;
}
