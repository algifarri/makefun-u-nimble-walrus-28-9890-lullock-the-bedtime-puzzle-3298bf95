// Lullock — one place for every number that shapes the session.
// Nothing here is a score, a timer or a fail state: only the gentle pace
// of the rings, the dimming of the sky and the breathing at the end.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;
export const CENTER_X = CANVAS_WIDTH / 2;
export const CENTER_Y = 296;

// The three rings, outside in. Each ring turns until its home angle lines
// the crescent and the stars up with the sleeping moon.
export const RING_RADII = [96, 146, 196];
export const RING_WIDTH = 34;
export const SEGMENTS_PER_RING = 8;

// How far a ring may sit from home and still settle, in radians.
export const SETTLE_TOLERANCE = 0.07;
// Speed of a keyboard nudge, radians per second: slow on purpose.
export const KEY_TURN_SPEED = 0.38;
// Speed of a mouse-wheel nudge, radians per wheel step.
export const WHEEL_TURN_SPEED = 0.05;
// How quickly a settling ring eases into its home angle.
export const SETTLE_EASE = 0.08;

// The sky dims from this brightness to this one as the rings settle.
export const BRIGHT_START = 1.0;
export const BRIGHT_END = 0.42;
// The sound quiets from this gain to this one over the same journey.
export const VOLUME_START = 0.9;
export const VOLUME_END = 0.22;

// The closing breathing cue: four slow breaths, in then out.
export const BREATH_COUNT = 4;
export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const BREATH_HOLD_MS = 800;

// Calm palette: dusky violet-blue at the start, deep night at the end.
export const SKY_TOP_START = [58, 66, 112];
export const SKY_BOTTOM_START = [26, 30, 58];
export const SKY_TOP_END = [13, 16, 36];
export const SKY_BOTTOM_END = [6, 8, 20];
export const MOON_COLOR = '#f2e7c9';
export const RING_COLORS = ['#b9a7d9', '#9fb4d8', '#d8b49f'];
export const STAR_COLOR = '#e8ecf7';

// Gentle lines the session shows as the night deepens.
export const CAPTIONS = {
  welcome: 'Turn the rings until the moon is whole.',
  oneResting: 'One ring is resting. The night grows quieter.',
  twoResting: 'Two rings are resting. Almost asleep.',
  breathingIn: 'Breathe in…',
  breathingOut: '…and breathe out.',
  goodnight: 'Goodnight. Sleep well.',
};
