// The painter: one canvas, one soft night.
// The sky, the moon and the ring are drawn from the world's dimness, so the scene darkens by
// small steps as motes settle — dusk indigo at the start, deep night by the breathing cue —
// while the stars grow clearer against it. No hard edges, no bright flashes, no fast motion.

import { BREATH, FIELD, FONT, MOTES, PALETTE, POOL, SANS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_REST = 'rest';

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function lerpColour(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

function moteColour(mote, alpha) {
  return `hsla(${mote.hue}, 55%, ${mote.light}%, ${alpha})`;
}

/** Fit the 1280x720 field into the window, letterboxed, and return the scale and offset. */
function fitCanvas(canvas) {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  return { scale, offsetX, offsetY };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvas.clientWidth * ratio);
    canvas.height = Math.floor(canvas.clientHeight * ratio);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawSky(dim) {
    const top = lerpColour(PALETTE.duskTop, PALETTE.nightTop, dim);
    const bottom = lerpColour(PALETTE.duskBottom, PALETTE.nightBottom, dim);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(state, dim) {
    // Stars brighten as the sky darkens: the night gives back what the dusk took.
    const starAlpha = 0.25 + 0.65 * dim;
    for (const star of state.stars) {
      const twinkle = 0.6 + 0.4 * Math.sin(state.time * star.speed + star.twinkle);
      ctx.globalAlpha = starAlpha * twinkle;
      ctx.fillStyle = '#e8ecf7';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFireflies(state, dim) {
    for (const fly of state.fireflies) {
      const x = fly.x + Math.cos(state.time * fly.speed + fly.phase) * fly.radius;
      const y = fly.y + Math.sin(state.time * fly.speed * 0.7 + fly.phase) * 18;
      const glow = 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(state.time * 0.5 + fly.phase * 2));
      ctx.globalAlpha = glow * (1 - dim * 0.5);
      ctx.fillStyle = '#e9d9a0';
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(state, dim, moonScale, moonAlpha) {
    const scale = moonScale ?? 1;
    const alpha = moonAlpha ?? 1;
    const glowRadius = POOL.moonRadius * scale * (2.6 + 0.5 * dim);
    const glow = ctx.createRadialGradient(
      POOL.centreX, POOL.centreY, POOL.moonRadius * scale * 0.4,
      POOL.centreX, POOL.centreY, glowRadius,
    );
    glow.addColorStop(0, `hsla(46, 55%, 82%, ${(0.34 - 0.1 * dim) * alpha})`);
    glow.addColorStop(1, 'hsla(46, 55%, 82%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(POOL.centreX, POOL.centreY, glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.moonCore;
    ctx.globalAlpha = (0.96 - 0.12 * dim) * alpha;
    ctx.beginPath();
    ctx.arc(POOL.centreX, POOL.centreY, POOL.moonRadius * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Two quiet craters, drawn once, never animated: the moon is the still point of the night.
    ctx.fillStyle = `rgba(190, 175, 140, ${0.35 * alpha})`;
    ctx.beginPath();
    ctx.arc(POOL.centreX - 22 * scale, POOL.centreY - 14 * scale, 12 * scale, 0, Math.PI * 2);
    ctx.arc(POOL.centreX + 26 * scale, POOL.centreY + 20 * scale, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHollows(world) {
    for (const mote of world.state.motes) {
      const pos = world.hollowPosition(mote);
      ctx.strokeStyle = mote.settled ? moteColour(mote, 0.95) : moteColour(mote, 0.4);
      ctx.lineWidth = mote.settled ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 17, 0, Math.PI * 2);
      ctx.stroke();
      if (mote.settled) {
        const glow = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, 34);
        glow.addColorStop(0, moteColour(mote, 0.5 * mote.settleGlow));
        glow.addColorStop(1, moteColour(mote, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawRing(world) {
    ctx.strokeStyle = lerpColour(PALETTE.ring, PALETTE.ringSettled, world.dimness() * 0.5);
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(POOL.centreX, POOL.centreY, POOL.ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawMotes(world) {
    for (const mote of world.state.motes) {
      const pos = world.motePosition(mote);
      const halo = ctx.createRadialGradient(pos.x, pos.y, 1, pos.x, pos.y, 30);
      halo.addColorStop(0, moteColour(mote, 0.75));
      halo.addColorStop(1, moteColour(mote, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = moteColour(mote, 0.95);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, mote.settled ? 9 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(pos.x - 3, pos.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawText(text, x, y, font, colour, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A soft dark halo keeps the words readable wherever a mote drifts behind them.
    ctx.shadowColor = 'rgba(5, 6, 15, 0.85)';
    ctx.shadowBlur = 10;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function drawTitle(state) {
    drawText('Lullock', 640, 104, `56px ${FONT}`, PALETTE.text, 0.95);
    drawText('a slow puzzle for quiet nights', 640, 148, `italic 21px ${FONT}`, PALETTE.muted, 0.9);
    drawText('Turn the ring — gently — until each mote finds the hollow of its own colour.', 640, 640, `17px ${SANS}`, PALETTE.muted, 0.85);
    drawText('← → or drag to turn · no score · no timer · nothing to lose', 640, 668, `15px ${SANS}`, PALETTE.muted, 0.7);
    drawText('press space or click to begin', 640, 556, `18px ${SANS}`, PALETTE.text, 0.8 + 0.2 * Math.sin(state.time * 0.8));
  }

  function drawPlayCaption(world) {
    const left = MOTES.length - world.state.settledCount;
    const line = left === 0
      ? 'the last mote is home — breathe…'
      : left === MOTES.length
        ? 'turn the ring until a mote meets its hollow'
        : left === 1
          ? 'one mote left, drifting home'
          : `${world.state.settledCount} mote${world.state.settledCount === 1 ? '' : 's'} home — ${left} still drifting`;
    drawText(line, 640, 640, `18px ${FONT}`, PALETTE.text, 0.85);
    drawText('← → or drag to turn · the night dims as the motes settle', 640, 668, `14px ${SANS}`, PALETTE.muted, 0.7);
  }

  function drawBreath(world) {
    const state = world.state;
    const scale = world.breathScale();
    // The circle breathes wider than the moon, so the cue — not the moon — is the focus now.
    const radius = 178 * scale;
    const glow = ctx.createRadialGradient(POOL.centreX, POOL.centreY, radius * 0.4, POOL.centreX, POOL.centreY, radius * 1.5);
    glow.addColorStop(0, 'hsla(46, 45%, 78%, 0.28)');
    glow.addColorStop(1, 'hsla(46, 45%, 78%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(POOL.centreX, POOL.centreY, radius * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'hsla(46, 50%, 82%, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(POOL.centreX, POOL.centreY, radius, 0, Math.PI * 2);
    ctx.stroke();
    const word = state.breathPhase === 'in' ? 'breathe in…' : 'breathe out…';
    drawText(word, POOL.centreX, POOL.centreY, `30px ${FONT}`, PALETTE.text, 0.95);
    const breathNumber = Math.min(state.breathIndex + 1, BREATH.count);
    drawText(`breath ${breathNumber} of ${BREATH.count}`, 640, 640, `17px ${SANS}`, PALETTE.muted, 0.85);
    drawText('let the ring rest — the puzzle is done', 640, 668, `14px ${SANS}`, PALETTE.muted, 0.7);
  }

  function drawRest() {
    drawText('Sleep well.', 640, 330, `44px ${FONT}`, PALETTE.text, 0.95);
    drawText('The motes are home and the moon will keep the night.', 640, 388, `19px ${FONT}`, PALETTE.muted, 0.9);
    drawText('press R to begin another quiet night, or close the tab and rest', 640, 668, `15px ${SANS}`, PALETTE.muted, 0.75);
  }

  /** Paint the world on `screen`: title, play, breath or rest. */
  function draw(world, screen) {
    const dim = world.dimness();
    const { scale, offsetX, offsetY } = fitCanvas(canvas);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawSky(dim);
    drawStars(world.state, dim);
    drawFireflies(world.state, dim);
    if (screen === SCREEN_BREATH) {
      // The moon settles smaller and dimmer while the breathing circle takes the centre.
      drawMoon(world.state, dim, 0.62, 0.7);
      drawBreath(world);
      return;
    }
    if (screen === SCREEN_REST) {
      drawMoon(world.state, dim);
      drawHollows(world);
      drawMotes(world);
      drawRest();
      return;
    }
    drawMoon(world.state, dim);
    drawRing(world);
    drawHollows(world);
    drawMotes(world);
    if (screen === SCREEN_TITLE) drawTitle(world.state);
    else drawPlayCaption(world);
  }

  return { draw, resize };
}
