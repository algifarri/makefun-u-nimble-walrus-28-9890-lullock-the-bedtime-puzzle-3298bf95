// Lullock — the ring puzzle: one wooden ring of eight wedge tiles that
// turns slowly under the player's hand, and three verses that ask the
// player to settle one glowing wing-piece under the moonbeam at the top.
//
// The three wing-pieces (crescent, eye-spot, star) sit on three
// neighbouring slots and travel with the ring. A verse is settled when the
// middle wing-piece rests near the top of the ring and the ring is nearly
// still; the ring then eases itself the last little way home, a soft chime
// sounds, the room dims one step and the next verse begins. There is no
// wrong move: turning either way is fine, and nothing times out.
import {
  KEY_TORQUE,
  MAX_ANGULAR_SPEED,
  SETTLE_STILL,
  SETTLE_WINDOW,
  SLOT_ANGLE,
  SLOT_COUNT,
  VERSES,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

const TWO_PI = Math.PI * 2;
const TOP_ANGLE = -Math.PI / 2; // the top of the ring, where the moonbeam falls

/** Wrap an angle into (-PI, PI]. */
export function wrapAngle(a) {
  let v = a % TWO_PI;
  if (v <= -Math.PI) v += TWO_PI;
  if (v > Math.PI) v -= TWO_PI;
  return v;
}

/** The eight painted marks on the ring's tiles, in slot order. */
export const TILE_MARKS = [
  'crescent',
  'leaf',
  'eye',
  'dot',
  'star',
  'wave',
  'moth',
  'dot',
];

/**
 * A fresh puzzle. The ring starts with the first verse's wing-piece off to
 * one side, so the first thing the player does is turn, slowly, toward it.
 */
export function makePuzzle(seed) {
  return {
    seed,
    phase: PHASE_TITLE,
    angle: 0,
    velocity: 0,
    verseIndex: 0,
    settled: 0, // verses settled so far: 0, 1, 2, then 3 opens the breathing cue
    settling: 0, // 0..1 progress of the gentle snap-to-place after a verse settles
    settleFrom: 0,
    verseMessage: '',
    messageTime: 0,
    dragging: false,
    lastPointerAngle: 0,
    keys: { left: false, right: false },
    time: 0,
  };
}

/** The slot whose centre currently sits nearest the top of the ring. */
export function topSlot(puzzle) {
  const rel = wrapAngle(TOP_ANGLE - puzzle.angle);
  const idx = Math.round(rel / SLOT_ANGLE);
  return ((idx % SLOT_COUNT) + SLOT_COUNT) % SLOT_COUNT;
}

/** The middle wing-piece's slot for the current verse. */
export function versePieceSlot(puzzle) {
  return VERSES[puzzle.verseIndex].startSlot;
}

/** Angle of the middle wing-piece's centre, in world space. */
export function pieceAngle(puzzle) {
  return puzzle.angle + versePieceSlot(puzzle) * SLOT_ANGLE;
}

/** How far the wing-piece is from the top, in radians (0 = under the beam). */
export function pieceDistance(puzzle) {
  return Math.abs(wrapAngle(pieceAngle(puzzle) - TOP_ANGLE));
}

/** The verse's target ring angle: the angle that puts the piece at the top. */
export function targetAngle(puzzle) {
  return TOP_ANGLE - versePieceSlot(puzzle) * SLOT_ANGLE;
}

/** Start a session: the title fades and the first verse begins. */
export function beginSession(puzzle) {
  puzzle.phase = PHASE_PLAY;
  puzzle.verseIndex = 0;
  puzzle.settled = 0;
  puzzle.settling = 0;
  puzzle.verseMessage = VERSES[0].hint;
  puzzle.messageTime = 0;
}

/** Begin the next verse, or the breathing cue when the third verse settles. */
function advanceVerse(puzzle) {
  puzzle.settled += 1;
  puzzle.settling = 0;
  if (puzzle.settled >= VERSES.length) {
    puzzle.phase = PHASE_BREATH;
    puzzle.verseMessage = '';
    return;
  }
  puzzle.verseIndex = puzzle.settled;
  puzzle.verseMessage = VERSES[puzzle.verseIndex].hint;
  puzzle.messageTime = 0;
}

/**
 * Step the puzzle one frame (dt seconds). Dragging turns the ring with the
 * pointer; arrow keys nudge it gently; otherwise it coasts to a slow stop.
 * Returns 'settled' on the frame a verse completes, else null.
 */
export function updatePuzzle(puzzle, dt) {
  puzzle.time += dt;
  puzzle.messageTime += dt;

  if (puzzle.phase !== PHASE_PLAY) return null;

  // The gentle snap after a verse settles: ease the ring the last little way.
  if (puzzle.settling > 0) {
    puzzle.settling = Math.min(1, puzzle.settling + dt / 1.4);
    const t = puzzle.settling;
    const eased = 1 - (1 - t) * (1 - t);
    puzzle.angle = puzzle.settleFrom + wrapAngle(targetAngle(puzzle) - puzzle.settleFrom) * eased;
    puzzle.velocity = 0;
    if (puzzle.settling >= 1) {
      puzzle.settling = 0;
      advanceVerse(puzzle);
    }
    return null;
  }

  // Arrow keys: a soft push, capped well below any hurry.
  let push = 0;
  if (puzzle.keys.left) push -= KEY_TORQUE;
  if (puzzle.keys.right) push += KEY_TORQUE;
  puzzle.velocity += push * dt;

  // Friction: the ring coasts to a slow stop on its own.
  puzzle.velocity *= Math.pow(0.12, dt);
  if (Math.abs(puzzle.velocity) > MAX_ANGULAR_SPEED) {
    puzzle.velocity = Math.sign(puzzle.velocity) * MAX_ANGULAR_SPEED;
  }
  if (Math.abs(puzzle.velocity) < 0.002 && push === 0) puzzle.velocity = 0;
  puzzle.angle = wrapAngle(puzzle.angle + puzzle.velocity * dt);

  // A verse settles when its wing-piece rests under the moonbeam and the
  // ring is nearly still. The snap then finishes the job for the player.
  if (pieceDistance(puzzle) < SETTLE_WINDOW && Math.abs(puzzle.velocity) < SETTLE_STILL) {
    puzzle.settling = 0.0001;
    puzzle.settleFrom = puzzle.angle;
    puzzle.velocity = 0;
    return 'settled';
  }
  return null;
}

/** Pointer down on the ring: take hold of it. Returns true when grabbed. */
export function grabRing(puzzle, pointerAngle) {
  puzzle.dragging = true;
  puzzle.lastPointerAngle = pointerAngle;
  puzzle.velocity = 0;
  return true;
}

/** Pointer move while holding the ring: turn it with the hand, slowly. */
export function dragRing(puzzle, pointerAngle, dt) {
  if (!puzzle.dragging) return;
  const delta = wrapAngle(pointerAngle - puzzle.lastPointerAngle);
  puzzle.lastPointerAngle = pointerAngle;
  // Clamp how far one move may turn the ring: no flick can spin it.
  const step = Math.max(-MAX_ANGULAR_SPEED * dt * 3, Math.min(MAX_ANGULAR_SPEED * dt * 3, delta));
  puzzle.angle = wrapAngle(puzzle.angle + step);
  puzzle.velocity = dt > 0 ? step / dt : 0;
  if (Math.abs(puzzle.velocity) > MAX_ANGULAR_SPEED) {
    puzzle.velocity = Math.sign(puzzle.velocity) * MAX_ANGULAR_SPEED;
  }
}

/** Pointer up: let go; the ring keeps a little of the hand's motion. */
export function releaseRing(puzzle) {
  puzzle.dragging = false;
  puzzle.velocity *= 0.35;
}

/** How dim the room is now: 0 at the start, deeper with every settled verse. */
export function dimLevel(puzzle) {
  if (puzzle.phase === PHASE_BREATH || puzzle.phase === PHASE_DONE) return 1;
  return puzzle.settled / VERSES.length;
}
