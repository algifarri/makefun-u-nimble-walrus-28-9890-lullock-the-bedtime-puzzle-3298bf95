// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon-dial's centre and the three rings that turn around it. */
export const DIAL = {
  x: 640,
  y: 345,
  moonRadius: 62,
  radii: [108, 162, 216],
  /** A ring settles when its star sits this close to the notch, in radians. */
  settleTolerance: 0.09,
  /** How close counts as "nearly there" when the dimming follows the turn, in radians. */
  nearDistance: 1.2,
  /** The gentlest pace: a ring never turns faster than this, radians per second. */
  maxTurnSpeed: 0.45,
  /** Keyboard turning speed, radians per second while a key is held. */
  keyTurnSpeed: 0.4,
};

/** The notch every star must rest in: straight up from the moon. */
export const NOTCH_ANGLE = -Math.PI / 2;

/** How the light falls as the puzzle settles: dim 0 is dusk, dim 1 is almost night. */
export const DIM = {
  /** Dim level at the start, before any ring has moved toward rest. */
  start: 0.1,
  /** Dim level when every ring has settled and the breathing cue begins. */
  settled: 0.78,
  /** How fast the light follows the puzzle, per second (slow exponential easing). */
  followRate: 0.22,
};

/** The breathing cue: four slow breaths, then good night. */
export const BREATH = {
  breaths: 4,
  inSeconds: 4,
  outSeconds: 6,
  /** Quiet pause after the last ring settles, before the first breath. */
  settlePauseSeconds: 1.6,
  minCircleRadius: 58,
  maxCircleRadius: 148,
};

/** Sound starts quiet and fades toward near-silence as the scene dims. */
export const SOUND = {
  masterStart: 0.055,
  masterEnd: 0.008,
};

export const PALETTE = {
  skyTop: '#2b2f55',
  skyMid: '#4a3f63',
  skyLow: '#7a5f74',
  star: '#f4ead2',
  moon: '#f6ead2',
  moonGlow: '#e8d9b8',
  hillFar: '#2a2450',
  hillNear: '#1b1830',
  ring: '#e6dcff',
  ringSettled: '#f0d28c',
  firefly: '#e8f0a8',
  text: '#f2ead8',
  mutedText: '#c9bdd4',
  windowGlow: '#ffcf7d',
};

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
