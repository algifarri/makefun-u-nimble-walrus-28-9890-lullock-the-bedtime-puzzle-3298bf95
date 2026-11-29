// Lullock — the closing breathing cue.
// When the last ring settles, the puzzle is done and the session ends the
// way a lullaby ends: four slow breaths, in and out, the halo growing as
// you breathe in and shrinking as you breathe out. No buttons to press,
// nothing to win; just the breath, then goodnight.

import {
  BREATH_COUNT,
  BREATH_IN_MS,
  BREATH_OUT_MS,
  BREATH_HOLD_MS,
  CAPTIONS,
} from './config.js';

export class BreathingCue {
  constructor() {
    this.active = false;
    this.done = false;
    this.elapsed = 0;
    this.breath = 0;
    this.phase = 'in';
    this.phaseElapsed = 0;
  }

  begin() {
    this.active = true;
    this.done = false;
    this.elapsed = 0;
    this.breath = 0;
    this.phase = 'in';
    this.phaseElapsed = 0;
  }

  totalMs() {
    return BREATH_COUNT * (BREATH_IN_MS + BREATH_HOLD_MS + BREATH_OUT_MS);
  }

  isDone() {
    return this.done;
  }

  // 0 at the start of a breath in, 1 at its fullest, back toward 0 as you
  // breathe out: the halo's size follows the breath, never the clock.
  haloPhase() {
    if (!this.active) return 0;
    if (this.phase === 'in') {
      return Math.min(1, this.phaseElapsed / BREATH_IN_MS);
    }
    if (this.phase === 'hold') return 1;
    return Math.max(0, 1 - this.phaseElapsed / BREATH_OUT_MS);
  }

  text() {
    if (this.phase === 'out') return CAPTIONS.breathingOut;
    return CAPTIONS.breathingIn;
  }

  update(dtMs) {
    if (!this.active || this.done) return;
    this.elapsed += dtMs;
    this.phaseElapsed += dtMs;
    const inMs = BREATH_IN_MS;
    const holdMs = BREATH_HOLD_MS;
    const outMs = BREATH_OUT_MS;
    if (this.phase === 'in' && this.phaseElapsed >= inMs) {
      this.phase = 'hold';
      this.phaseElapsed = 0;
    } else if (this.phase === 'hold' && this.phaseElapsed >= holdMs) {
      this.phase = 'out';
      this.phaseElapsed = 0;
    } else if (this.phase === 'out' && this.phaseElapsed >= outMs) {
      this.breath += 1;
      if (this.breath >= BREATH_COUNT) {
        this.done = true;
        this.active = false;
      } else {
        this.phase = 'in';
        this.phaseElapsed = 0;
      }
    }
  }
}
