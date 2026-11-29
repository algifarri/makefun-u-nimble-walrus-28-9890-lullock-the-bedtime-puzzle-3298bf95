// Lullock — everything the eye sees, drawn on one canvas: the night
// window, the moon, the wooden ring and its painted tiles, the moonbeam,
// the fireflies, and the slow darkening that deepens with every verse.
// All art is drawn here in code — no images, no fonts from the network —
// in a low-contrast palette that stays readable as the room dims.
import {
  CANVAS_H,
  CANVAS_W,
  PALETTE,
  RING_CX,
  RING_CY,
  RING_INNER,
  RING_OUTER,
  SLOT_ANGLE,
  SLOT_COUNT,
  VERSES,
} from './config.js';
import { dimLevel, pieceDistance, TILE_MARKS, versePieceSlot } from './puzzle.js';
import { makeRng, range } from './random.js';

const TWO_PI = Math.PI * 2;

// The night sky's stars and fireflies are placed once from a fixed seed,
// so the scene is the same every time the app opens.
function makeSky(seed) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: range(rng, 20, CANVAS_W - 20),
      y: range(rng, 16, 300),
      r: range(rng, 0.6, 1.8),
      twinkle: range(rng, 0, TWO_PI),
      speed: range(rng, 0.15, 0.5),
    });
  }
  const fireflies = [];
  for (let i = 0; i < 7; i += 1) {
    fireflies.push({
      x: range(rng, 90, CANVAS_W - 90),
      y: range(rng, 330, 540),
      phase: range(rng, 0, TWO_PI),
      speed: range(rng, 0.1, 0.28),
      r: range(rng, 1.6, 2.6),
    });
  }
  return { stars, fireflies };
}

const SKY = makeSky(20261129);

/** Draw one painted mark on a tile, centred at (0,0), radius r. */
function drawMark(ctx, mark, r, glow) {
  ctx.save();
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  ctx.strokeStyle = PALETTE.ink;
  ctx.fillStyle = PALETTE.ink;
  if (glow) {
    ctx.shadowColor = PALETTE.mothGlow;
    ctx.shadowBlur = r * 0.7;
    ctx.strokeStyle = '#6b5220';
    ctx.fillStyle = '#6b5220';
  }
  if (mark === 'crescent') {
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI * 0.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 0.1, r * 0.8, Math.PI * 0.3, Math.PI * 1.7);
    ctx.stroke();
  } else if (mark === 'eye') {
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.55, 0, 0, TWO_PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, TWO_PI);
    ctx.fill();
  } else if (mark === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (mark === 'leaf') {
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.45, r, 0.5, 0, TWO_PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.7);
    ctx.lineTo(r * 0.3, -r * 0.7);
    ctx.stroke();
  } else if (mark === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.7, 0, 0);
    ctx.quadraticCurveTo(r * 0.5, r * 0.7, r, 0);
    ctx.stroke();
  } else if (mark === 'moth') {
    ctx.beginPath();
    ctx.ellipse(-r * 0.45, -r * 0.2, r * 0.5, r * 0.75, -0.5, 0, TWO_PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.45, -r * 0.2, r * 0.5, r * 0.75, 0.5, 0, TWO_PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.16, r * 0.5, 0, 0, TWO_PI);
    ctx.fill();
  } else {
    // dot: a small quiet mark for the plain tiles.
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

/** The wooden ring and its eight painted tiles. */
function drawRing(ctx, puzzle, time) {
  const cx = RING_CX;
  const cy = RING_CY;
  const glowSlots = new Set();
  if (puzzle.phase === 'play') {
    const mid = versePieceSlot(puzzle);
    glowSlots.add(mid);
    glowSlots.add((mid + SLOT_COUNT - 1) % SLOT_COUNT);
    glowSlots.add((mid + 1) % SLOT_COUNT);
  }
  // How close the wing-piece is to the beam: the beam warms as it nears.
  const nearness = puzzle.phase === 'play' ? Math.max(0, 1 - pieceDistance(puzzle) / 1.2) : 0;

  // The ring's wooden body.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, RING_OUTER, 0, TWO_PI);
  ctx.arc(cx, cy, RING_INNER, 0, TWO_PI, true);
  ctx.fillStyle = PALETTE.wood;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, RING_OUTER, 0, TWO_PI);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, RING_INNER, 0, TWO_PI);
  ctx.stroke();
  ctx.restore();

  // The eight tiles, turning with the ring.
  for (let slot = 0; slot < SLOT_COUNT; slot += 1) {
    const a0 = puzzle.angle + slot * SLOT_ANGLE - SLOT_ANGLE / 2;
    const a1 = a0 + SLOT_ANGLE;
    const mid = (a0 + a1) / 2;
    const isGlow = glowSlots.has(slot);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * (RING_INNER + 6), cy + Math.sin(a0) * (RING_INNER + 6));
    ctx.arc(cx, cy, RING_OUTER - 6, a0, a1);
    ctx.lineTo(cx + Math.cos(a1) * (RING_INNER + 6), cy + Math.sin(a1) * (RING_INNER + 6));
    ctx.arc(cx, cy, RING_INNER + 6, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = isGlow ? '#f6e8c4' : PALETTE.tile;
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (isGlow) {
      ctx.save();
      ctx.shadowColor = PALETTE.mothGlow;
      ctx.shadowBlur = 18 + nearness * 22;
      ctx.fillStyle = 'rgba(255, 233, 168, 0.35)';
      ctx.fill();
      ctx.restore();
    }
    // The painted mark, upright to the tile.
    const mx = cx + Math.cos(mid) * ((RING_INNER + RING_OUTER) / 2);
    const my = cy + Math.sin(mid) * ((RING_INNER + RING_OUTER) / 2);
    ctx.translate(mx, my);
    ctx.rotate(mid + Math.PI / 2);
    drawMark(ctx, TILE_MARKS[slot], 22, isGlow);
    ctx.restore();
  }

  // The moonbeam: a soft cone of light at the top of the ring, warming as
  // the wing-piece draws near.
  ctx.save();
  ctx.translate(cx, cy - RING_OUTER - 20);
  const beam = ctx.createLinearGradient(0, 0, 0, 130);
  beam.addColorStop(0, `rgba(245, 233, 200, ${0.22 + nearness * 0.25})`);
  beam.addColorStop(1, 'rgba(245, 233, 200, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.lineTo(52, 130);
  ctx.lineTo(-52, 130);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // The hub: a small brass pin and the sleeping moth at the ring's heart.
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, TWO_PI);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 0.25) * 0.05);
  drawMark(ctx, 'moth', 20, puzzle.settled >= VERSES.length);
  ctx.restore();
}

/** The moon, the stars and the fireflies of the night window. */
function drawSky(ctx, time, dim) {
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Stars grow clearer as the room dims: the night comes out.
  const starAlpha = 0.35 + dim * 0.6;
  for (const s of SKY.stars) {
    const tw = 0.7 + 0.3 * Math.sin(time * s.speed + s.twinkle);
    ctx.fillStyle = `rgba(240, 235, 215, ${starAlpha * tw})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TWO_PI);
    ctx.fill();
  }

  // The moon, high and quiet, upper left.
  ctx.save();
  ctx.translate(120, 92);
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
  glow.addColorStop(0, 'rgba(245, 233, 200, 0.5)');
  glow.addColorStop(1, 'rgba(245, 233, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = '#f2e7c9';
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 175, 140, 0.5)';
  ctx.beginPath();
  ctx.arc(-10, -8, 7, 0, TWO_PI);
  ctx.arc(8, 10, 5, 0, TWO_PI);
  ctx.arc(12, -12, 4, 0, TWO_PI);
  ctx.fill();
  ctx.restore();

  // Fireflies drift low and slow, fading as the night deepens.
  for (const f of SKY.fireflies) {
    const x = f.x + Math.sin(time * f.speed + f.phase) * 26;
    const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 14;
    const a = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 0.7 + f.phase * 3))) * (1 - dim * 0.7);
    ctx.fillStyle = `rgba(255, 240, 180, ${a})`;
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, TWO_PI);
    ctx.fill();
  }
}

/** Small centred text helper. */
function text(ctx, str, x, y, size, color, italic = false) {
  ctx.fillStyle = color;
  ctx.font = `${italic ? 'italic ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The three verse moons at the top of the screen: one fills per verse. */
function drawVerseMoons(ctx, puzzle) {
  const y = 30;
  for (let i = 0; i < VERSES.length; i += 1) {
    const x = CANVAS_W / 2 + (i - 1) * 34;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, TWO_PI);
    ctx.strokeStyle = PALETTE.textSoft;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (i < puzzle.settled) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fill();
    }
    ctx.restore();
  }
}

/** The title screen: the name, the invitation, and how to turn the ring. */
function drawTitle(ctx, puzzle, time) {
  text(ctx, 'Lullock', CANVAS_W / 2, 84, 50, PALETTE.text);
  text(ctx, 'a bedtime puzzle that dims you to sleep', CANVAS_W / 2, 122, 17, PALETTE.textSoft, true);
  text(ctx, 'Drag the ring, or use the arrow keys — slowly.', CANVAS_W / 2, CANVAS_H - 78, 15, PALETTE.textSoft, true);
  text(ctx, 'Settle each wing-piece in the moonbeam. There is no hurry, and nothing to win.', CANVAS_W / 2, CANVAS_H - 56, 15, PALETTE.textSoft, true);
  const pulse = 0.55 + 0.45 * Math.sin(time * 0.9);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Begin the wind-down', CANVAS_W / 2, 612, 17, PALETTE.mothGlow);
  ctx.restore();
}

/** The breathing cue: a circle that swells and shrinks with the breath. */
function drawBreath(ctx, breath, time) {
  const t = breath.phaseTime;
  const cycle = breath.inSeconds + breath.outSeconds;
  const inCycle = t % cycle;
  const breathingIn = inCycle < breath.inSeconds;
  const p = breathingIn ? inCycle / breath.inSeconds : 1 - (inCycle - breath.inSeconds) / breath.outSeconds;
  const eased = 0.5 - 0.5 * Math.cos(p * Math.PI);
  const r = 46 + eased * 62;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 300);
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.6);
  glow.addColorStop(0, 'rgba(247, 239, 219, 0.28)');
  glow.addColorStop(1, 'rgba(247, 239, 219, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.6, 0, TWO_PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TWO_PI);
  ctx.strokeStyle = PALETTE.breath;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  text(ctx, breathingIn ? 'Breathe in…' : 'Breathe out…', CANVAS_W / 2, 452, 26, PALETTE.breath);
  text(ctx, `breath ${breath.breathNumber} of ${breath.total}`, CANVAS_W / 2, 484, 14, PALETTE.textSoft, true);
  text(ctx, 'Let the day go, one slow breath at a time.', CANVAS_W / 2, 532, 15, PALETTE.textSoft, true);
}

/** The goodnight screen after the last breath. */
function drawDone(ctx) {
  text(ctx, 'Goodnight.', CANVAS_W / 2, 270, 44, PALETTE.text);
  text(ctx, 'The moth sleeps now. So can you.', CANVAS_W / 2, 322, 18, PALETTE.textSoft, true);
  text(ctx, 'Begin again', CANVAS_W / 2, 600, 17, PALETTE.mothGlow);
}

/**
 * Draw one frame. `game` carries the puzzle, the breath state, the sound
 * toggle and the running clock. The dim overlay is drawn last so the whole
 * room — ring, moon and all — darkens together as the verses settle.
 */
export function render(ctx, game) {
  const { puzzle, breath, time } = game;
  const dimAlpha = Math.min(0.62, dimLevel(puzzle) * 0.55);

  drawSky(ctx, time, dimAlpha);

  // The window frame around the night.
  ctx.save();
  ctx.strokeStyle = PALETTE.windowFrame;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, CANVAS_W - 14, CANVAS_H - 14);
  ctx.restore();

  if (puzzle.phase === 'breath') {
    drawBreath(ctx, breath, time);
  } else if (puzzle.phase === 'done') {
    drawDone(ctx);
  } else {
    drawRing(ctx, puzzle, time);
    if (puzzle.phase === 'title') drawTitle(ctx, puzzle, time);
    if (puzzle.phase === 'play') {
      drawVerseMoons(ctx, puzzle);
      if (puzzle.verseMessage && puzzle.messageTime < 9) {
        text(ctx, puzzle.verseMessage, CANVAS_W / 2, CANVAS_H - 78, 15, PALETTE.text, true);
      }
      if (puzzle.settled > 0 && puzzle.settled < VERSES.length && puzzle.messageTime < 9) {
        text(ctx, 'The room grows a little darker. The hum grows a little quieter.', CANVAS_W / 2, CANVAS_H - 56, 13, PALETTE.textSoft, true);
      }
    }
  }

  // The slow dimming: one translucent night laid over everything.
  if (dimAlpha > 0) {
    ctx.fillStyle = `rgba(10, 12, 28, ${dimAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Keep the words readable through the dark.
    if (puzzle.phase === 'play' && puzzle.verseMessage && puzzle.messageTime < 9) {
      text(ctx, puzzle.verseMessage, CANVAS_W / 2, CANVAS_H - 78, 15, PALETTE.text, true);
    }
  }

  // A small sound note, top right, so the player can find the quiet.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = "13px Georgia, serif";
  ctx.fillStyle = PALETTE.textSoft;
  ctx.fillText(game.soundOn ? 'sound on · M to mute' : 'sound off · M for sound', CANVAS_W - 24, 30);
  ctx.restore();
}
