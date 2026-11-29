// Lullock — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size. Everything here is tuned for slowness: the ring turns
// at a gentle pace, the scene dims by small steps, and nothing ever hurries the player.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moonpool: a ring of hollows around a central moon, where the motes come home. */
export const POOL = { centreX: 640, centreY: 372, ringRadius: 228, moonRadius: 74 };

/** Eight motes, one for each hollow: soft hues, never saturated, never loud. */
export const MOTES = [
  { name: 'rose', hue: 348, light: 76 },
  { name: 'amber', hue: 38, light: 72 },
  { name: 'mint', hue: 152, light: 70 },
  { name: 'sky', hue: 205, light: 74 },
  { name: 'lilac', hue: 268, light: 76 },
  { name: 'peach', hue: 22, light: 74 },
  { name: 'teal', hue: 178, light: 68 },
  { name: 'pearl', hue: 48, light: 84 },
];

/** How close, in radians, a mote must be to its hollow before it settles. */
export const SETTLE_TOLERANCE = 0.11;
/** The ring's fastest turn, radians a second — about twenty degrees, a slow hand. */
export const TURN_SPEED = 0.36;
/** How quickly the ring eases up to speed and back down again. */
export const TURN_EASE = 2.2;
/** How far an unsettled mote sways from its place on the ring, radians. */
export const SWAY = 0.05;

/** How much of the light is gone when every mote is home (0.62 of it leaves). */
export const DIM_PER_MOTE = 0.62 / MOTES.length;
/** How much of the sound is gone when every mote is home. */
export const QUIET_PER_MOTE = 0.55 / MOTES.length;

/** The closing breathing cue: three slow breaths, in for four seconds, out for six. */
export const BREATH = { count: 3, inSeconds: 4, outSeconds: 6, pauseBefore: 1.4 };

/** The soft pentatonic ladder the settling chimes climb, one note per mote home. */
export const CHIME_FREQUENCIES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5, 1174.66];

export const PALETTE = {
  duskTop: '#2c3554',
  duskBottom: '#191d33',
  nightTop: '#0b0e1e',
  nightBottom: '#05060f',
  ring: '#8d97b8',
  ringSettled: '#c9d2ea',
  text: '#dfe4f2',
  muted: '#9aa3bd',
  moonCore: '#f4ecd8',
  moonGlow: '#e8dcb8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
