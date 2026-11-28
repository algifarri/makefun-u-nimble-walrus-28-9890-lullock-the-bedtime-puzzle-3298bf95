// The renderer: one canvas, one night. It paints the dusk sky, the stars, the moon with its
// three turning rings, the hills and the little lit cottage below, the fireflies, then the
// dimming veil over it all, and finally the breathing circle and the words. Nothing flashes.
import { BREATH, DIAL, FIELD, FONT_BODY, FONT_TITLE, NOTCH_ANGLE, PALETTE } from './config.js';
import { breathCircleRadius, breathPhase, breathWords } from './breathing.js';
import { puzzleProgress } from './puzzle.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_END = 'end';

/** A five-pointed star path, centred on (x, y), outer radius r. */
function starPath(ctx, x, y, r) {
  const inner = r * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky(ctx, dim) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  void dim;
}

function drawStars(ctx, stars, time, dim) {
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
    const alpha = star.alpha * twinkle * (1 - dim * 0.5);
    if (alpha <= 0.02) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, dim) {
  const glow = ctx.createRadialGradient(DIAL.x, DIAL.y, DIAL.moonRadius * 0.4, DIAL.x, DIAL.y, DIAL.moonRadius * 3.2);
  glow.addColorStop(0, 'rgba(246, 234, 210, 0.30)');
  glow.addColorStop(0.5, 'rgba(246, 234, 210, 0.08)');
  glow.addColorStop(1, 'rgba(246, 234, 210, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, DIAL.moonRadius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1 - dim * 0.25;
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, DIAL.moonRadius, 0, Math.PI * 2);
  ctx.fill();
  // Two soft craters, barely there, so the moon feels round.
  ctx.fillStyle = 'rgba(214, 196, 160, 0.5)';
  ctx.beginPath();
  ctx.arc(DIAL.x - 18, DIAL.y - 12, 11, 0, Math.PI * 2);
  ctx.arc(DIAL.x + 16, DIAL.y + 18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHills(ctx, dim) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.bezierCurveTo(220, 500, 420, 620, 700, 580);
  ctx.bezierCurveTo(980, 545, 1150, 610, 1280, 570);
  ctx.lineTo(1280, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.bezierCurveTo(260, 600, 520, 680, 820, 645);
  ctx.bezierCurveTo(1020, 622, 1160, 668, 1280, 640);
  ctx.lineTo(1280, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
  void dim;
}

function drawCottage(ctx, dim) {
  // A tiny house on the far hill, its one window warm while the night is still young.
  const x = 1000;
  const y = 588;
  const windowAlpha = Math.max(0.12, 0.95 - dim * 0.9);
  ctx.fillStyle = '#241f3d';
  ctx.fillRect(x, y, 64, 46);
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 32, y - 26);
  ctx.lineTo(x + 70, y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = windowAlpha;
  ctx.fillStyle = PALETTE.windowGlow;
  ctx.fillRect(x + 26, y + 16, 13, 15);
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, fireflies, time, dim) {
  for (const fly of fireflies) {
    const x = fly.x + Math.sin(time * fly.driftSpeed + fly.phase) * fly.drift;
    const y = fly.y + Math.cos(time * fly.driftSpeed * 0.8 + fly.phase) * fly.drift * 0.6;
    const glow = 0.5 + 0.5 * Math.sin(time * fly.blinkSpeed + fly.phase * 2);
    const alpha = fly.alpha * glow * (1 - dim * 0.85);
    if (alpha <= 0.03) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(x, y, fly.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRings(ctx, puzzle, selectedRing, dim, time) {
  puzzle.rings.forEach((ring, index) => {
    const radius = DIAL.radii[index];
    const settled = ring.settled;
    const isSelected = index === selectedRing;
    // The ring itself: a thin circle, gold once it has settled.
    ctx.strokeStyle = settled ? PALETTE.ringSettled : PALETTE.ring;
    ctx.globalAlpha = settled ? 0.85 : isSelected ? 0.55 : 0.32;
    ctx.lineWidth = settled ? 4 : isSelected ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    // The notch at the top: a short golden arc the star must rest in.
    ctx.globalAlpha = settled ? 0.95 : 0.6;
    ctx.strokeStyle = PALETTE.ringSettled;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(DIAL.x, DIAL.y, radius, NOTCH_ANGLE - 0.07, NOTCH_ANGLE + 0.07);
    ctx.stroke();
    // The star the player turns, with a soft glow that grows as it nears rest.
    const starX = DIAL.x + Math.cos(ring.angle) * radius;
    const starY = DIAL.y + Math.sin(ring.angle) * radius;
    const glowRadius = 26 + ring.settleGlow * 22 + Math.sin(time * 1.2 + index) * 2;
    const glow = ctx.createRadialGradient(starX, starY, 2, starX, starY, glowRadius);
    glow.addColorStop(0, settled ? 'rgba(240, 210, 140, 0.55)' : 'rgba(244, 234, 210, 0.4)');
    glow.addColorStop(1, 'rgba(244, 234, 210, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(starX, starY, glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = settled ? 1 : 0.9;
    ctx.fillStyle = settled ? PALETTE.ringSettled : PALETTE.star;
    starPath(ctx, starX, starY, settled ? 15 : 12);
    ctx.fill();
    // Two small companion dots on each ring, so the turn is easy to follow.
    for (const offset of [2.1, 4.2]) {
      const dotX = DIAL.x + Math.cos(ring.angle + offset) * radius;
      const dotY = DIAL.y + Math.sin(ring.angle + offset) * radius;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = PALETTE.ring;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  void dim;
}

function drawHint(ctx, progress, screen) {
  if (screen !== SCREEN_PLAY) return;
  const alpha = Math.max(0, 0.85 - progress * 1.4);
  if (alpha <= 0.02) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = PALETTE.mutedText;
  ctx.font = `16px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('drag a ring to turn it  ·  ← → turn  ·  ↑ ↓ choose a ring', FIELD.width / 2, 700);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `64px ${FONT_TITLE}`;
  ctx.fillText('Lullock', FIELD.width / 2, 128);
  ctx.font = `italic 22px ${FONT_TITLE}`;
  ctx.fillStyle = PALETTE.mutedText;
  ctx.fillText('a slow puzzle for sleepy heads', FIELD.width / 2, 164);
  ctx.font = `17px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('turn the three rings until the stars rest — then breathe', FIELD.width / 2, 668);
  ctx.font = `15px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.mutedText;
  ctx.fillText('drag a ring, or press any key, to begin', FIELD.width / 2, 694);
}

function drawDimVeil(ctx, dim) {
  if (dim <= 0.005) return;
  ctx.fillStyle = `rgba(7, 7, 26, ${dim.toFixed(3)})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawBreathing(ctx, breathing, dim) {
  const radius = breathCircleRadius(breathing);
  const { breathIndex } = breathPhase(breathing);
  const glow = ctx.createRadialGradient(DIAL.x, DIAL.y, radius * 0.3, DIAL.x, DIAL.y, radius * 1.6);
  glow.addColorStop(0, 'rgba(240, 210, 140, 0.16)');
  glow.addColorStop(1, 'rgba(240, 210, 140, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 210, 140, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(DIAL.x, DIAL.y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `30px ${FONT_TITLE}`;
  ctx.fillText(breathWords(breathing), DIAL.x, DIAL.y + 12);
  ctx.font = `16px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.mutedText;
  ctx.fillText(`breath ${Math.min(breathIndex + 1, BREATH.breaths)} of ${BREATH.breaths}`, FIELD.width / 2, 560);
  void dim;
}

function drawEnd(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `58px ${FONT_TITLE}`;
  ctx.fillText('good night', FIELD.width / 2, 320);
  ctx.font = `italic 21px ${FONT_TITLE}`;
  ctx.fillStyle = PALETTE.mutedText;
  ctx.fillText('the stars are settled', FIELD.width / 2, 360);
  ctx.font = `15px ${FONT_BODY}`;
  ctx.fillText('press R to begin again', FIELD.width / 2, 560);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    /** Paint one frame of `world` on `screen`, at animation time `time` (seconds). */
    draw(world, screen, time) {
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      const offsetX = (canvas.width - FIELD.width * scale) / 2;
      const offsetY = (canvas.height - FIELD.height * scale) / 2;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#14142a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      drawSky(ctx, world.dim);
      drawStars(ctx, world.stars, time, world.dim);
      drawMoon(ctx, world.dim);
      drawHills(ctx, world.dim);
      drawCottage(ctx, world.dim);
      drawFireflies(ctx, world.fireflies, time, world.dim);
      drawRings(ctx, world.puzzle, world.selectedRing, world.dim, time);
      drawDimVeil(ctx, world.dim);
      if (screen === SCREEN_TITLE) drawTitle(ctx);
      if (screen === SCREEN_PLAY) drawHint(ctx, puzzleProgress(world.puzzle), screen);
      if (screen === SCREEN_BREATHING) drawBreathing(ctx, world.breathing, world.dim);
      if (screen === SCREEN_END) drawEnd(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    },
  };
}
