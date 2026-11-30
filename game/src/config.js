// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
// The palette is a calm, low-contrast night: deep indigo, soft gold moonlight, pale stars.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The 3x3 board of night pieces. */
export const GRID = { cols: 3, rows: 3, tile: 148, gap: 14, x: 404, y: 150 };

/** Seconds one piece takes to turn a quarter turn: slow on purpose, never a snap. */
export const ROTATE_SECONDS = 0.8;

/** How dark the room gets once every piece has settled (0 = noon, 1 = pitch black). */
export const DIM_MAX = 0.62;

/** How much of the sound fades away by the time the puzzle is done. */
export const SOUND_FADE = 0.8;

/** The closing breathing cue: seconds in, seconds out, and how many slow breaths. */
export const BREATH = { inSeconds: 4, outSeconds: 6, cycles: 3 };

export const PALETTE = {
  backdrop: '#0e1120',
  skyTop: '#1d2440',
  skyBottom: '#12172c',
  tile: '#252e52',
  tileSettled: '#2e3a63',
  tileEdge: '#3d4a78',
  moonbeam: '#f2cf9a',
  moonbeamSettled: '#f7e3b8',
  star: '#e8ecff',
  text: '#f3ead8',
  muted: '#9aa3c0',
  gold: '#e8c98a',
  glow: '#f7e8c3',
  panel: '#12172c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
