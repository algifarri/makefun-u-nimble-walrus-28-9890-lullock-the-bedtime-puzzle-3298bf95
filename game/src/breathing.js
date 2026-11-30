// The closing breathing cue: once the last piece settles, the session ends on slow breaths —
// four seconds in, six seconds out, three breaths, then goodnight. No countdown numbers, no
// hurry: one glowing orb that grows as you breathe in and shrinks as you breathe out.

import { BREATH } from './config.js';
import { smoothstep } from './dimming.js';

export function createBreathing() {
  const state = {
    active: false,
    elapsed: 0,
    cycle: 1,
    phase: 'in',
    phaseT: 0,
    done: false,
    /** Set when a new phase begins, so the caller can play its swell. */
    phaseChanged: false,
  };

  function start() {
    state.active = true;
    state.elapsed = 0;
    state.cycle = 1;
    state.phase = 'in';
    state.phaseT = 0;
    state.done = false;
    state.phaseChanged = true;
  }

  /** Advance the cue one step. The orb's size follows the breath, eased at both ends. */
  function step(dt) {
    if (!state.active || state.done) return;
    state.elapsed += dt;
    const cycleSeconds = BREATH.inSeconds + BREATH.outSeconds;
    const intoCycle = state.elapsed % cycleSeconds;
    const cycle = Math.min(BREATH.cycles, 1 + Math.floor(state.elapsed / cycleSeconds));
    const phase = intoCycle < BREATH.inSeconds ? 'in' : 'out';
    const phaseT = phase === 'in'
      ? intoCycle / BREATH.inSeconds
      : (intoCycle - BREATH.inSeconds) / BREATH.outSeconds;
    if (phase !== state.phase || cycle !== state.cycle) state.phaseChanged = true;
    state.cycle = cycle;
    state.phase = phase;
    state.phaseT = phaseT;
    if (state.elapsed >= BREATH.cycles * cycleSeconds) {
      state.done = true;
      state.phaseT = 1;
    }
  }

  /** The orb's radius as a fraction of its full size: grows on the in-breath, shrinks out. */
  function radius() {
    const eased = smoothstep(state.phaseT);
    return state.phase === 'in' ? 0.55 + 0.45 * eased : 1 - 0.45 * eased;
  }

  /** Place the cue mid-breath (for the staged screenshot scene). */
  function seek(seconds) {
    state.active = true;
    state.done = false;
    state.elapsed = seconds;
    state.phaseChanged = false;
    step(0);
  }

  return { state, start, step, radius, seek };
}
