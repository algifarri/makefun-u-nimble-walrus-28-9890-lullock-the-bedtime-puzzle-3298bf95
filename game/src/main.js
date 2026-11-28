// SPDX-License-Identifier: MIT
// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The session moves between four screens: title, play, the breathing cue, and good night.
//
// ?seed=N fixes the night sky. ?shot=start|dimmed|breathing (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { DIAL, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, puzzleComplete, puzzleProgress, resetPuzzle, stepRing, turnRingTarget } from './puzzle.js';
import { dimTargetFor, easeDimLevel } from './dimming.js';
import { createBreathing, stepBreathing } from './breathing.js';
import { createSound, playSettleChime, setSoundProgress, startSound } from './sound.js';
import { ACTION_BEGIN, ACTION_NEXT_RING, ACTION_PREV_RING, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_BREATHING, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

/** The night sky: eighty stars and sixteen fireflies, placed once from the seed. */
function createNightSky(random) {
  const stars = [];
  for (let i = 0; i < 80; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * 560,
      size: 0.6 + random() * 1.6,
      alpha: 0.35 + random() * 0.6,
      twinkleSpeed: 0.4 + random() * 1.2,
      twinklePhase: random() * Math.PI * 2,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 16; i += 1) {
    fireflies.push({
      x: 80 + random() * (FIELD.width - 160),
      y: 430 + random() * 190,
      size: 1.6 + random() * 1.8,
      alpha: 0.4 + random() * 0.5,
      drift: 12 + random() * 22,
      driftSpeed: 0.15 + random() * 0.25,
      blinkSpeed: 0.5 + random() * 0.9,
      phase: random() * Math.PI * 2,
    });
  }
  return { stars, fireflies };
}

const random = createRandom(seed);
const sky = createNightSky(random);
const world = {
  puzzle: createPuzzle(random),
  breathing: createBreathing(),
  stars: sky.stars,
  fireflies: sky.fireflies,
  dim: 0.1,
  selectedRing: 0,
};
const sound = createSound();
const renderer = createRenderer(canvas);

/** A handle for local checks: the live screen, progress, dim and settled rings. */
window.__lullock = {
  screen: () => currentScreen,
  progress: () => puzzleProgress(world.puzzle),
  dim: () => world.dim,
  settledCount: () => world.puzzle.rings.filter((ring) => ring.settled).length,
  ringAngles: () => world.puzzle.rings.map((ring) => ring.angle),
};

let currentScreen = SCREEN_TITLE;

function runShot(name) {
  const scene = stageShot(name, world);
  currentScreen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world, currentScreen, 6.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginNight() {
    startSound(sound);
    if (currentScreen === SCREEN_TITLE) {
      currentScreen = SCREEN_PLAY;
      announce('Lullock. Turn the rings until the stars rest.');
    }
  }

  function beginAgain() {
    resetPuzzle(world.puzzle, createRandom(Math.floor(Math.random() * 4294967296)));
    world.breathing = createBreathing();
    world.dim = 0.1;
    world.selectedRing = 0;
    currentScreen = SCREEN_PLAY;
    announce('A fresh night. Turn the rings until the stars rest.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) beginNight();
    if (actions & ACTION_RESTART && (currentScreen === SCREEN_END || currentScreen === SCREEN_TITLE)) beginAgain();
    if (actions & ACTION_NEXT_RING) world.selectedRing = (world.selectedRing + 1) % DIAL.radii.length;
    if (actions & ACTION_PREV_RING) {
      world.selectedRing = (world.selectedRing + DIAL.radii.length - 1) % DIAL.radii.length;
    }
    const dragged = input.activeRing();
    if (dragged !== -1) world.selectedRing = dragged;
  }

  function step() {
    if (currentScreen !== SCREEN_PLAY) return;
    // The pointer's drag, and the held arrow key, turn the chosen ring's target.
    const dragDelta = input.takeDragDelta();
    const dragged = input.activeRing();
    if (dragDelta !== 0 && dragged !== -1) turnRingTarget(world.puzzle.rings[dragged], dragDelta);
    const held = input.heldTurnDirection();
    if (held !== 0) turnRingTarget(world.puzzle.rings[world.selectedRing], held * DIAL.keyTurnSpeed * STEP);
    let settledNow = false;
    for (const ring of world.puzzle.rings) {
      if (stepRing(ring, STEP)) settledNow = true;
    }
    if (settledNow) {
      playSettleChime(sound);
      if (puzzleComplete(world.puzzle)) {
        currentScreen = SCREEN_BREATHING;
        announce('The stars are settled. Breathe in… breathe out…');
      } else {
        announce('A star rests.');
      }
    }
    // The light and the sound follow the puzzle, slowly.
    const progress = puzzleProgress(world.puzzle);
    world.dim = easeDimLevel(world.dim, dimTargetFor(progress, false), STEP);
    setSoundProgress(sound, progress);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (currentScreen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else if (currentScreen === SCREEN_BREATHING) {
      while (accumulator >= STEP) {
        if (stepBreathing(world.breathing, STEP)) {
          currentScreen = SCREEN_END;
          announce('Good night. The stars are settled.');
        }
        world.dim = easeDimLevel(world.dim, dimTargetFor(1, true), STEP);
        setSoundProgress(sound, 1);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, currentScreen, now / 1000);
  }

  announce('Lullock. Drag a ring, or press any key, to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
