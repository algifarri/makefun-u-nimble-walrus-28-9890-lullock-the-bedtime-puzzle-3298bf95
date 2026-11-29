// Lullock — shared constants: palette, timings and the three verses.
// One session is three slow verses, then a breathing cue. Nothing here
// hurries: every speed is capped low on purpose, and every fade is long.
export const CANVAS_W = 960;
export const CANVAS_H = 640;
export const RING_CX = 480;
export const RING_CY = 350;
export const RING_OUTER = 195;
export const RING_INNER = 115;
export const SLOT_COUNT = 8;
export const SLOT_ANGLE = (Math.PI * 2) / SLOT_COUNT;

// The ring never spins fast: a tired hand turning it is the whole pace.
export const MAX_ANGULAR_SPEED = 0.55; // radians per second
export const DRAG_GAIN = 1.0;
export const KEY_TORQUE = 0.9; // radians per second squared, gentle
export const SETTLE_WINDOW = 0.10; // radians from the top that counts as aligned
export const SETTLE_STILL = 0.12; // radians per second: the ring must be nearly still

// Dimming and quieting build one step per settled verse.
export const DIM_PER_VERSE = 0.19;
export const DIM_BASE = 0.0;
export const VOLUME_START = 0.16;
export const VOLUME_PER_VERSE = 0.045;
export const VOLUME_BREATH = 0.02;

// The breathing cue: three slow breaths, in for four seconds, out for six.
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 3;

// Each verse asks for one wing-piece to be settled under the moonbeam.
// The three wing-pieces travel together on three neighbouring slots; the
// middle piece is the one the moonbeam must catch.
export const VERSES = [
  { name: 'the crescent', piece: 'crescent', startSlot: 5, hint: 'Turn the ring, slowly, until the crescent rests in the moonbeam.' },
  { name: 'the eye-spot', piece: 'eye', startSlot: 2, hint: 'The eye-spot drifts. Follow it round, unhurried, to the light.' },
  { name: 'the star', piece: 'star', startSlot: 6, hint: 'One more turn. Let the star settle where the moonbeam falls.' },
];

// The palette stays low-contrast and warm-dark so it stays readable as it dims.
export const PALETTE = {
  skyTop: '#2c3550',
  skyBottom: '#171d33',
  windowFrame: '#4a3a2c',
  wood: '#6b4f35',
  woodDark: '#4e3823',
  woodLight: '#8a6a45',
  tile: '#efe6d2',
  tileDim: '#c9bda1',
  ink: '#3a2f22',
  gold: '#e8c87a',
  mothGlow: '#ffe9a8',
  moonbeam: '#f5e9c8',
  text: '#f2ead8',
  textSoft: '#cbbf9f',
  breath: '#f7efdb',
};
