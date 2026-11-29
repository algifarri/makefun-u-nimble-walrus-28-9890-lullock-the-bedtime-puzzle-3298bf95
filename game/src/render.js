// Lullock — everything the eye sees, drawn on one canvas.
// A dusky sky that deepens as the rings settle, stars that emerge as the
// light falls, a sleeping moon at the centre, and three rings of fragments
// turning slowly around it. The picture stays readable as it darkens:
// soft shapes, low contrast, nothing that flashes or startles.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  CENTER_X,
  CENTER_Y,
  RING_WIDTH,
  SEGMENTS_PER_RING,
  SKY_TOP_START,
  SKY_BOTTOM_START,
  SKY_TOP_END,
  SKY_BOTTOM_END,
  MOON_COLOR,
  RING_COLORS,
  STAR_COLOR,
} from './config.js';

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function rgb(color) {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

// Stars placed once, deterministically, so the sky never shimmers anew.
const STARS = [];
{
  let seed = 20261130;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 90; i += 1) {
    STARS.push({
      x: next() * CANVAS_WIDTH,
      y: next() * CANVAS_HEIGHT,
      r: 0.6 + next() * 1.5,
      phase: next() * Math.PI * 2,
      speed: 0.25 + next() * 0.4,
    });
  }
}

export class SkyRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  clear() {
    this.ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // brightness 1 is the dusky opening, 0.42 the deep night at the end.
  drawSky(brightness, time) {
    const t = 1 - brightness;
    const top = mix(SKY_TOP_START, SKY_TOP_END, t);
    const bottom = mix(SKY_BOTTOM_START, SKY_BOTTOM_END, t);
    const gradient = this.ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, rgb(top));
    gradient.addColorStop(1, rgb(bottom));
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // Stars grow clearer as the sky darkens: the night gives them back.
    const starAlpha = 0.25 + t * 0.65;
    for (const star of STARS) {
      const twinkle = 0.75 + 0.25 * Math.sin(time * star.speed + star.phase);
      this.ctx.globalAlpha = starAlpha * twinkle;
      this.ctx.fillStyle = STAR_COLOR;
      this.ctx.beginPath();
      this.ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1;
  }

  drawMoon(brightness, progress) {
    const ctx = this.ctx;
    // The moon waxes a little as the puzzle comes together.
    const radius = 46 + progress * 8;
    const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, radius * 0.4, CENTER_X, CENTER_Y, radius * 2.6);
    glow.addColorStop(0, 'rgba(242, 231, 201, 0.28)');
    glow.addColorStop(1, 'rgba(242, 231, 201, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MOON_COLOR;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
    ctx.fill();
    // Closed eyes and a quiet mouth: the moon is already asleep.
    ctx.strokeStyle = 'rgba(90, 76, 52, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(CENTER_X + side * 17, CENTER_Y - 6, 8, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y + 14, 7, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    // A soft shadow creeps across the moon as the night deepens.
    ctx.globalAlpha = (1 - brightness) * 0.35;
    ctx.fillStyle = '#10142a';
    ctx.beginPath();
    ctx.arc(CENTER_X + 18, CENTER_Y - 10, radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawRing(ring, index, selected, time) {
    const ctx = this.ctx;
    const step = (Math.PI * 2) / SEGMENTS_PER_RING;
    const inner = ring.radius - RING_WIDTH / 2;
    const outer = ring.radius + RING_WIDTH / 2;
    // The ring's own faint track.
    ctx.strokeStyle = 'rgba(207, 212, 230, 0.14)';
    ctx.lineWidth = RING_WIDTH;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    // Selection: a slow-breathing glow around the chosen ring.
    if (selected && !ring.settled) {
      const pulse = 0.10 + 0.06 * Math.sin(time * 0.9);
      ctx.strokeStyle = `rgba(232, 236, 247, ${pulse})`;
      ctx.lineWidth = RING_WIDTH + 10;
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let s = 0; s < SEGMENTS_PER_RING; s += 1) {
      const a0 = ring.angle + s * step + 0.03;
      const a1 = ring.angle + (s + 1) * step - 0.03;
      const kind = segmentKind(index, s);
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, outer, a0, a1);
      ctx.arc(CENTER_X, CENTER_Y, inner, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = ring.settled
        ? 'rgba(242, 231, 201, 0.30)'
        : hexWithAlpha(RING_COLORS[index], 0.34);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 236, 247, 0.30)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // The fragment this segment carries, placed mid-arc.
      const mid = ring.angle + (s + 0.5) * step;
      const mx = CENTER_X + Math.cos(mid) * ring.radius;
      const my = CENTER_Y + Math.sin(mid) * ring.radius;
      if (kind === 'crescent') this.drawCrescent(mx, my, mid);
      else if (kind === 'star') this.drawStar(mx, my, 7, ring.settled);
      else {
        ctx.fillStyle = 'rgba(232, 236, 247, 0.55)';
        ctx.beginPath();
        ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // A small home marker on the ring's track: the place it wants to rest.
    const homeAngle = ring.home;
    const hx = CENTER_X + Math.cos(homeAngle) * ring.radius;
    const hy = CENTER_Y + Math.sin(homeAngle) * ring.radius;
    ctx.fillStyle = ring.settled ? 'rgba(242, 231, 201, 0.95)' : 'rgba(232, 236, 247, 0.45)';
    ctx.beginPath();
    ctx.arc(hx, hy, ring.settled ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (ring.settling > 0) {
      ctx.globalAlpha = ring.settling * 0.5;
      ctx.strokeStyle = MOON_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  drawCrescent(x, y, angle) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = MOON_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 24, 48, 0.9)';
    ctx.beginPath();
    ctx.arc(4, -2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawStar(x, y, size, settled) {
    const ctx = this.ctx;
    ctx.fillStyle = settled ? MOON_COLOR : STAR_COLOR;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? size : size * 0.38;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // The closing breathing cue: a halo that grows as you breathe in and
  // shrinks as you breathe out, with the words beneath it.
  drawBreathing(phase, text, brightness) {
    const ctx = this.ctx;
    const base = 70;
    const radius = base + phase * 46;
    const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, radius * 0.3, CENTER_X, CENTER_Y, radius * 1.9);
    glow.addColorStop(0, `rgba(242, 231, 201, ${0.30 + phase * 0.18})`);
    glow.addColorStop(1, 'rgba(242, 231, 201, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 231, 201, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8ecf7';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, CENTER_X, CENTER_Y + 150);
  }

  drawTitle(brightness) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e8ecf7';
    ctx.font = '64px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Lullock', CENTER_X, 118);
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = 'rgba(232, 236, 247, 0.8)';
    ctx.fillText('a bedtime puzzle that dims you to sleep', CENTER_X, 160);
  }

  drawGoodnight() {
    const ctx = this.ctx;
    ctx.fillStyle = '#e8ecf7';
    ctx.font = '44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Goodnight.', CENTER_X, 130);
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = 'rgba(232, 236, 247, 0.8)';
    ctx.fillText('The moon is whole, and so is the night.', CENTER_X, 172);
  }

  // A veil over the whole scene: the dimming itself, smooth and even.
  // The sky already darkens with the brightness, so the veil stays light.
  drawVeil(brightness) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(5, 7, 18, ${(1 - brightness) * 0.4})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

function hexWithAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function segmentKind(ringIndex, segmentIndex) {
  const crescent = [0, 1, 7];
  if (crescent.includes(segmentIndex)) return 'crescent';
  return (segmentIndex + ringIndex) % 3 === 0 ? 'star' : 'dot';
}
