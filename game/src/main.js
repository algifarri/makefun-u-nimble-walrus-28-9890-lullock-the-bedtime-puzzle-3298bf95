// Lullock — the session itself: one slow rotating puzzle that gradually
// dims and quiets, then closes on a short breathing cue.
// Phases: title → play → breathing → goodnight. There is no score, no
// timer, no fail state and no fast action: the whole point is a calm
// wind-down for an adult who plays to switch off.
//
// Open with ?shot=start, ?shot=mid, ?shot=breath or ?shot=night to see a
// later moment of a session at once; the screenshots were taken that way,
// from this same code, in a real browser.

import {
  BRIGHT_START,
  BRIGHT_END,
  CAPTIONS,
} from './config.js';
import { MoonringPuzzle } from './puzzle.js';
import { SkyRenderer } from './render.js';
import { PuzzleInput } from './input.js';
import { LullabyAudio } from './audio.js';
import { BreathingCue } from './breathing.js';

const canvas = document.getElementById('sky');
const captionEl = document.getElementById('caption');
const beginBtn = document.getElementById('beginBtn');
const soundBtn = document.getElementById('soundBtn');
const againBtn = document.getElementById('againBtn');

const renderer = new SkyRenderer(canvas);
const audio = new LullabyAudio();
const breathing = new BreathingCue();

let puzzle = new MoonringPuzzle();
let phase = 'title';
let time = 0;
let lastFrame = 0;
let breathingStartedAt = 0;
let caption = CAPTIONS.welcome;

function brightnessFor(progress) {
  return BRIGHT_START + (BRIGHT_END - BRIGHT_START) * progress;
}

function setCaption(text) {
  caption = text;
  captionEl.textContent = text;
}

function updateCaption() {
  if (phase !== 'play') return;
  if (puzzle.settledCount === 1) setCaption(CAPTIONS.oneResting);
  else if (puzzle.settledCount === 2) setCaption(CAPTIONS.twoResting);
  else if (puzzle.settledCount === 0) setCaption(CAPTIONS.welcome);
}

function beginSession() {
  audio.start();
  phase = 'play';
  beginBtn.hidden = true;
  setCaption(CAPTIONS.welcome);
}

function beginBreathing() {
  phase = 'breathing';
  breathing.begin();
  breathingStartedAt = time;
  setCaption(CAPTIONS.breathingIn);
  againBtn.hidden = true;
}

function endSession() {
  phase = 'goodnight';
  setCaption(CAPTIONS.goodnight);
  againBtn.hidden = false;
}

function restartSession() {
  puzzle = new MoonringPuzzle();
  input.puzzle = puzzle;
  phase = 'play';
  againBtn.hidden = true;
  setCaption(CAPTIONS.welcome);
}

const input = new PuzzleInput(canvas, puzzle, {
  onFirstGesture: () => {
    if (phase === 'title') beginSession();
  },
  onEnter: () => {
    if (phase === 'title') beginSession();
  },
});

beginBtn.addEventListener('click', beginSession);
againBtn.addEventListener('click', restartSession);
soundBtn.addEventListener('click', () => {
  const enabled = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', String(enabled));
  soundBtn.textContent = enabled ? 'Sound on' : 'Sound off';
  audio.setEnabled(enabled);
  if (enabled) audio.start();
});

// Preset moments of a session, used for the screenshots: the same code,
// the same canvas, just further along the night.
function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'start') {
    // Leave the title screen as it opens: title, rings and sleeping moon.
  } else if (shot === 'mid') {
    beginSession();
    puzzle.rings[0].settled = true;
    puzzle.rings[0].angle = puzzle.rings[0].home;
    puzzle.settledCount = 1;
    updateCaption();
  } else if (shot === 'breath') {
    beginSession();
    for (const ring of puzzle.rings) {
      ring.settled = true;
      ring.angle = ring.home;
    }
    puzzle.settledCount = puzzle.rings.length;
    beginBreathing();
    // Two seconds into the first breath in: the halo half grown, the words clear.
    breathing.update(2000);
  } else if (shot === 'night') {
    beginSession();
    for (const ring of puzzle.rings) {
      ring.settled = true;
      ring.angle = ring.home;
    }
    puzzle.settledCount = puzzle.rings.length;
    breathing.begin();
    breathing.update(breathing.totalMs());
    endSession();
  }
}

function draw() {
  const progress = puzzle.progress();
  const brightness = brightnessFor(progress);
  renderer.clear();
  renderer.drawSky(brightness, time);
  renderer.drawMoon(brightness, progress);
  // The rings show from the title onward, so the first screen already
  // shows the puzzle the session is about.
  for (let i = 0; i < puzzle.rings.length; i += 1) {
    renderer.drawRing(puzzle.rings[i], i, phase === 'play' && puzzle.selected === i, time);
  }
  if (phase === 'title') {
    renderer.drawTitle(brightness);
  }
  if (phase === 'breathing') {
    renderer.drawBreathing(breathing.haloPhase(), breathing.text(), brightness);
  }
  if (phase === 'goodnight') {
    renderer.drawGoodnight();
  }
  // The veil is the dimming itself: it deepens smoothly as the rings rest.
  if (phase !== 'title') renderer.drawVeil(brightness);
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastFrame) / 1000 || 0);
  lastFrame = timestamp;
  time += dt;
  input.update(dt);
  puzzle.update(dt);
  if (phase === 'play') {
    const progress = puzzle.progress();
    audio.quietTo(progress);
    updateCaption();
    if (puzzle.isComplete()) beginBreathing();
  } else if (phase === 'breathing') {
    breathing.update(dt * 1000);
    setCaption(breathing.text());
    audio.quietTo(1);
    if (breathing.isDone()) endSession();
  }
  draw();
  requestAnimationFrame(frame);
}

setCaption(CAPTIONS.welcome);
applyShotPreset();
requestAnimationFrame(frame);
