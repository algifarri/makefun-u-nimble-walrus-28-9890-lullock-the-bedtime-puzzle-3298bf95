// Drawing only: the puzzle's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Soft gold moonbeams on deep indigo, canvas text for the title and the hints.
// The dimming is one dark veil laid over the board, then the stars are drawn on top of it,
// so they brighten as the room darkens and the board stays readable to the end.

import { FIELD, FONT, GRID, PALETTE } from './config.js';
import { EDGE_BOTTOM, EDGE_LEFT, EDGE_RIGHT, EDGE_TOP, rotateEdge } from './puzzle.js';
import { dimLevel, starLevel } from './dimming.js';
import { createRandom } from './random.js';
import { BREATH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_GOODNIGHT = 'goodnight';

const HALF = GRID.tile / 2;

/** Background stars, fixed by seed so the night never rearranges itself. */
const SKY_STARS = (() => {
  const random = createRandom(7);
  const stars = [];
  for (let index = 0; index < 80; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 0.8 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
    });
  }
  return stars;
})();

function roundRectPath(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

/** The point on a tile's edge, in tile-local coordinates (centre 0, 0). */
function edgePoint(edge) {
  if (edge === EDGE_TOP) return [0, -HALF];
  if (edge === EDGE_RIGHT) return [HALF, 0];
  if (edge === EDGE_BOTTOM) return [0, HALF];
  return [-HALF, 0];
}

/** The unit direction of an edge, from the tile's centre outward. */
function edgeDirection(edge) {
  if (edge === EDGE_TOP) return [0, -1];
  if (edge === EDGE_RIGHT) return [1, 0];
  if (edge === EDGE_BOTTOM) return [0, 1];
  return [-1, 0];
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** A window point (client pixels) mapped back into field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(progress) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawSkyStars(progress, time) {
    const level = starLevel(progress);
    for (const star of SKY_STARS) {
      const alpha = level * (0.7 + 0.3 * Math.sin(time * 0.7 + star.twinkle));
      context.globalAlpha = alpha;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoonbeam(tile) {
    const inEdge = rotateEdge(tile.inEdge, tile.rotation);
    const outEdge = rotateEdge(tile.outEdge, tile.rotation);
    const [ax, ay] = edgePoint(inEdge);
    const [bx, by] = edgePoint(outEdge);
    let cx;
    let cy;
    if ((inEdge + 2) % 4 === outEdge) {
      // Straight through: a gentle bow toward the edge clockwise from the entry.
      const [dx, dy] = edgeDirection(rotateEdge(inEdge, 1));
      cx = (ax + bx) / 2 + dx * 20;
      cy = (ay + by) / 2 + dy * 20;
    } else {
      // A bend: the control point sits near the corner the two edges share.
      const [dx, dy] = edgeDirection(inEdge);
      const [ex, ey] = edgeDirection(outEdge);
      cx = (dx + ex) * HALF * 0.92;
      cy = (dy + ey) * HALF * 0.92;
    }
    context.strokeStyle = tile.settled ? PALETTE.moonbeamSettled : PALETTE.moonbeam;
    context.lineWidth = 24;
    context.lineCap = 'round';
    context.shadowColor = PALETTE.glow;
    context.shadowBlur = tile.settled ? 26 : 14;
    context.beginPath();
    context.moveTo(ax, ay);
    context.quadraticCurveTo(cx, cy, bx, by);
    context.stroke();
    context.shadowBlur = 0;
  }

  function drawTileMark(tile) {
    if (tile.role === 'start') {
      const [ex, ey] = edgeDirection(rotateEdge(tile.inEdge, tile.rotation));
      const x = ex * (HALF - 16);
      const y = ey * (HALF - 16);
      context.fillStyle = PALETTE.glow;
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.tile;
      context.beginPath();
      context.arc(x + 5, y - 3, 10, 0, Math.PI * 2);
      context.fill();
    } else if (tile.role === 'end') {
      const [ex, ey] = edgeDirection(rotateEdge(tile.outEdge, tile.rotation));
      const x = ex * (HALF - 16);
      const y = ey * (HALF - 16);
      context.fillStyle = PALETTE.glow;
      context.shadowColor = PALETTE.glow;
      context.shadowBlur = 18;
      context.beginPath();
      context.arc(x, y, 8, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
      context.strokeStyle = PALETTE.glow;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 13, 0, Math.PI * 2);
      context.stroke();
    }
  }

  function drawTile(tile, progress) {
    const centre = { x: GRID.x + tile.col * (GRID.tile + GRID.gap) + HALF, y: GRID.y + tile.row * (GRID.tile + GRID.gap) + HALF };
    context.save();
    context.translate(centre.x, centre.y);
    roundRectPath(context, -HALF, -HALF, GRID.tile, GRID.tile, 18);
    context.fillStyle = tile.settled ? PALETTE.tileSettled : PALETTE.tile;
    context.fill();
    context.strokeStyle = PALETTE.tileEdge;
    context.lineWidth = 2;
    context.stroke();
    // The piece turns as one: its stars and moonbeam rotate with it.
    context.rotate((tile.displayAngle * Math.PI) / 180);
    for (const star of tile.stars) {
      context.globalAlpha = 0.45 + 0.55 * starLevel(progress);
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    drawMoonbeam(tile);
    drawTileMark(tile);
    context.restore();
    if (tile.settled) {
      context.strokeStyle = PALETTE.gold;
      context.globalAlpha = 0.75;
      context.lineWidth = 2;
      roundRectPath(context, centre.x - HALF + 4, centre.y - HALF + 4, GRID.tile - 8, GRID.tile - 8, 14);
      context.stroke();
      context.globalAlpha = 1;
    }
  }

  function drawSelection(selection, puzzle) {
    if (!selection) return;
    const tile = puzzle.state.tiles.find((t) => t.col === selection.col && t.row === selection.row);
    if (!tile || tile.settled) return;
    const x = GRID.x + tile.col * (GRID.tile + GRID.gap);
    const y = GRID.y + tile.row * (GRID.tile + GRID.gap);
    context.strokeStyle = PALETTE.text;
    context.globalAlpha = 0.85;
    context.lineWidth = 3;
    roundRectPath(context, x - 5, y - 5, GRID.tile + 10, GRID.tile + 10, 22);
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawTitle() {
    context.textBaseline = 'alphabetic';
    text('Lullock', FIELD.width / 2, 62, 46, PALETTE.text, 'center');
    text('turn the night pieces · settle the moonbeam · drift to sleep', FIELD.width / 2, 96, 19, PALETTE.muted, 'center');
  }

  function drawProgress(puzzle) {
    const total = puzzle.state.tiles.length;
    const spacing = 24;
    const startX = FIELD.width / 2 - ((total - 1) * spacing) / 2;
    for (let index = 0; index < total; index += 1) {
      const settled = puzzle.state.tiles[index].settled;
      context.fillStyle = settled ? PALETTE.gold : PALETTE.tileEdge;
      context.globalAlpha = settled ? 1 : 0.7;
      context.beginPath();
      context.arc(startX + index * spacing, 668, settled ? 7 : 5, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    const remaining = total - puzzle.state.settledCount;
    text(
      remaining === 0 ? 'the moonbeam is home' : `${remaining} piece${remaining === 1 ? '' : 's'} still turning`,
      FIELD.width / 2, 696, 17, PALETTE.muted, 'center',
    );
  }

  function drawHint() {
    text('Click a piece to turn it · ← → ↑ ↓ choose · R or Space turns the chosen piece', FIELD.width / 2, 646, 16, PALETTE.muted, 'center');
  }

  function drawTitlePanel() {
    const width = 620;
    const height = 250;
    const x = (FIELD.width - width) / 2;
    const y = 235;
    context.fillStyle = PALETTE.panel;
    context.globalAlpha = 0.88;
    roundRectPath(context, x, y, width, height, 24);
    context.fill();
    context.globalAlpha = 1;
    context.strokeStyle = PALETTE.tileEdge;
    context.lineWidth = 2;
    roundRectPath(context, x, y, width, height, 24);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('Lullock', FIELD.width / 2, y + 78, 54, PALETTE.text, 'center');
    text('a bedtime puzzle', FIELD.width / 2, y + 116, 22, PALETTE.muted, 'center');
    text('Turn the night pieces until the moonbeam finds its way home.', FIELD.width / 2, y + 162, 19, PALETTE.text, 'center');
    text('No score · no timer · no hurry — click or press Space to begin', FIELD.width / 2, y + 200, 17, PALETTE.gold, 'center');
  }

  function drawBreathing(breathing, time) {
    const orb = breathing.radius();
    const cx = FIELD.width / 2;
    const cy = 310;
    const maxRadius = 150;
    const gradient = context.createRadialGradient(cx, cy, 10, cx, cy, maxRadius * orb);
    gradient.addColorStop(0, 'rgba(247, 232, 195, 0.9)');
    gradient.addColorStop(0.55, 'rgba(232, 201, 138, 0.35)');
    gradient.addColorStop(1, 'rgba(232, 201, 138, 0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(cx, cy, maxRadius * orb, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.globalAlpha = 0.5;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(cx, cy, maxRadius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.textBaseline = 'alphabetic';
    text(breathing.state.phase === 'in' ? 'breathe in…' : 'breathe out…', FIELD.width / 2, 560, 44, PALETTE.text, 'center');
    text(
      `slow breath ${breathing.state.cycle} of ${BREATH.cycles} · in for ${BREATH.inSeconds}, out for ${BREATH.outSeconds}`,
      FIELD.width / 2, 600, 19, PALETTE.muted, 'center',
    );
  }

  function drawGoodnight() {
    context.textBaseline = 'alphabetic';
    text('Goodnight.', FIELD.width / 2, 300, 54, PALETTE.text, 'center');
    text('The moonbeam is home. Sleep well.', FIELD.width / 2, 352, 22, PALETTE.muted, 'center');
    text('Press Space or click to drift again', FIELD.width / 2, 404, 18, PALETTE.gold, 'center');
  }

  /** Paint one frame: the night, the board, the dimming veil, then the screen's own words. */
  function draw(viewModel, time) {
    const { puzzle, screen, selection, breathing } = viewModel;
    const progress = puzzle.progress();
    const dim = dimLevel(progress);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(progress);
    if (screen === SCREEN_BREATHING || screen === SCREEN_GOODNIGHT) {
      drawSkyStars(1, time);
      if (screen === SCREEN_BREATHING) drawBreathing(breathing, time);
      else drawGoodnight();
      return;
    }
    for (const tile of puzzle.state.tiles) drawTile(tile, progress);
    // The veil: the room darkens as pieces settle, never in one jump.
    if (dim > 0) {
      context.fillStyle = `rgba(5, 7, 18, ${dim.toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawSkyStars(progress, time);
    drawSelection(selection, puzzle);
    if (screen === SCREEN_TITLE) drawTitlePanel();
    else {
      drawTitle();
      drawProgress(puzzle);
      drawHint();
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
