// The moonpool's state: one slow rotating puzzle.
// Eight motes drift on a ring around the moon, each with a hollow of its own colour waiting on
// the still outer circle. The player turns the ring, gently, until a mote meets its hollow; it
// settles with a soft chime, the night dims a little and the hum quiets a little. When the last
// mote is home the session closes on a breathing cue. There is no score, no timer, no fail state
// and no fast action: the world only ever gets quieter.
//
// Phases: 'title' (the night before play), 'play' (turning the ring), 'breath' (the closing
// cue) and 'rest' (the session is over; the moon stays lit until the player begins again).

import {
  BREATH,
  CHIME_FREQUENCIES,
  MOTES,
  POOL,
  SETTLE_TOLERANCE,
  SWAY,
  TURN_EASE,
  TURN_SPEED,
} from './config.js';
import { range } from './random.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_REST = 4;

const TWO_PI = Math.PI * 2;

/** The shortest signed distance between two angles, in (-PI, PI]. */
export function angleDifference(from, to) {
  let d = (to - from) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d <= -Math.PI) d += TWO_PI;
  return d;
}

/** A fresh world from a random function: motes dealt around the ring, stars, fireflies. */
export function createWorld(random) {
  const state = {
    phase: 'title',
    time: 0,
    ringAngle: 0,
    ringSpeed: 0,
    settledCount: 0,
    breathIndex: 0,
    breathTime: 0,
    breathPhase: 'in',
    motes: [],
    stars: [],
    fireflies: [],
  };

  // The hollows sit evenly around the ring; each mote starts somewhere else on it, so the
  // player turns the ring to bring each one home in turn. The offsets come from a fixed ladder
  // with a small seeded jitter, shuffled — rejection sampling can paint itself into a corner
  // where no free angle is left, so the dealing is built to always fit.
  const ladder = [-2.55, -1.95, -1.35, -0.75, 0.8, 1.4, 2.0, 2.6];
  const offsets = ladder.map((base) => base + range(random, -0.05, 0.05));
  for (let index = offsets.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [offsets[index], offsets[other]] = [offsets[other], offsets[index]];
  }
  for (let index = 0; index < MOTES.length; index += 1) {
    const home = (index / MOTES.length) * TWO_PI - Math.PI / 2;
    state.motes.push({
      name: MOTES[index].name,
      hue: MOTES[index].hue,
      light: MOTES[index].light,
      home,
      offset: offsets[index],
      swayPhase: range(random, 0, TWO_PI),
      settled: false,
      settleGlow: 0,
    });
  }
  for (let index = 0; index < 110; index += 1) {
    state.stars.push({
      x: range(random, 0, 1280),
      y: range(random, 0, 560),
      radius: range(random, 0.5, 1.6),
      twinkle: range(random, 0, TWO_PI),
      speed: range(random, 0.2, 0.7),
    });
  }
  for (let index = 0; index < 7; index += 1) {
    state.fireflies.push({
      x: range(random, 80, 1200),
      y: range(random, 420, 660),
      phase: range(random, 0, TWO_PI),
      speed: range(random, 0.12, 0.3),
      radius: range(random, 22, 60),
    });
  }

  /** Where a mote sits right now: its home plus its offset, carried by the ring, swaying. */
  function moteAngle(mote) {
    if (mote.settled) return mote.home;
    const sway = Math.sin(state.time * 0.35 + mote.swayPhase) * SWAY;
    return mote.home + mote.offset + state.ringAngle + sway;
  }

  /** How much light has left the scene: 0 at the start, 1 when every mote is home. */
  function dimness() {
    return state.settledCount / MOTES.length;
  }

  function reset() {
    const fresh = createWorld(random);
    Object.assign(state, fresh.state);
  }

  function begin() {
    if (state.phase === 'title' || state.phase === 'rest') {
      if (state.phase === 'rest') reset();
      state.phase = 'play';
    }
  }

  /**
   * Advance the world one fixed step. `turn` is -1, 0 or 1 from the keys, or a drag's gentle
   * nudge added to the ring directly. Returns a bitmask of EVENT_SETTLE, EVENT_BREATH, EVENT_REST.
   */
  function step(dt, turn, dragTurn) {
    state.time += dt;
    let events = 0;
    if (state.phase === 'title') {
      // The night idles behind the title: motes sway, stars breathe, nothing is asked of anyone.
      return events;
    }
    if (state.phase === 'breath') {
      state.breathTime += dt;
      const span = state.breathPhase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
      if (state.breathTime >= span) {
        state.breathTime = 0;
        if (state.breathPhase === 'in') {
          state.breathPhase = 'out';
        } else {
          state.breathIndex += 1;
          if (state.breathIndex >= BREATH.count) {
            state.phase = 'rest';
            return EVENT_REST;
          }
          state.breathPhase = 'in';
        }
      }
      return events;
    }
    if (state.phase !== 'play') return events;

    // The ring eases toward its slow top speed and back down: no sudden starts, no sudden stops.
    const target = turn * TURN_SPEED;
    state.ringSpeed += (target - state.ringSpeed) * Math.min(1, TURN_EASE * dt);
    state.ringAngle = (state.ringAngle + state.ringSpeed * dt + (dragTurn || 0)) % TWO_PI;

    for (const mote of state.motes) {
      if (mote.settled) {
        mote.settleGlow = Math.min(1, mote.settleGlow + dt * 0.5);
        continue;
      }
      if (Math.abs(angleDifference(moteAngle(mote), mote.home)) < SETTLE_TOLERANCE) {
        mote.settled = true;
        mote.settleGlow = 0.2;
        state.settledCount += 1;
        events |= EVENT_SETTLE;
      }
    }
    if (state.settledCount === MOTES.length) {
      state.breathTime = -BREATH.pauseBefore;
      // The breath cue begins after a short hush, so the last chime has room to fade.
      state.phase = 'breath';
      state.breathIndex = 0;
      state.breathPhase = 'in';
      events |= EVENT_BREATH;
    }
    return events;
  }

  /** The chime for the mote that just settled: one rung up the ladder each time. */
  function settleFrequency() {
    return CHIME_FREQUENCIES[Math.min(state.settledCount, CHIME_FREQUENCIES.length) - 1];
  }

  /** The breathing circle's size right now, 0.55 at the bottom of a breath, 1 at the top. */
  function breathScale() {
    if (state.phase !== 'breath') return 0.55;
    const span = state.breathPhase === 'in' ? BREATH.inSeconds : BREATH.outSeconds;
    const t = Math.max(0, Math.min(1, state.breathTime / span));
    const eased = t * t * (3 - 2 * t);
    return state.breathPhase === 'in' ? 0.55 + 0.45 * eased : 1 - 0.45 * eased;
  }

  function motePosition(mote) {
    const angle = moteAngle(mote);
    return {
      x: POOL.centreX + Math.cos(angle) * POOL.ringRadius,
      y: POOL.centreY + Math.sin(angle) * POOL.ringRadius,
    };
  }

  function hollowPosition(mote) {
    return {
      x: POOL.centreX + Math.cos(mote.home) * POOL.ringRadius,
      y: POOL.centreY + Math.sin(mote.home) * POOL.ringRadius,
    };
  }

  return {
    state,
    reset,
    begin,
    step,
    dimness,
    moteAngle,
    motePosition,
    hollowPosition,
    settleFrequency,
    breathScale,
  };
}
