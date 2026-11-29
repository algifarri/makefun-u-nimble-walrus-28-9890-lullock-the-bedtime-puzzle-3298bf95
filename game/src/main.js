// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, the breathing cue and rest.
//
// ?seed=N fixes the night's dealing. ?shot=start|play|late|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { EVENT_REST, EVENT_SETTLE, createWorld } from './world.js';
import { ACTION_BEGIN, ACTION_RESTART, createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_REST, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each settle.
  function announce(message) {
    status.textContent = message;
  }

  function beginNight() {
    audio.ensureStarted();
    world.begin();
    if (world.state.phase === 'play') {
      screen = SCREEN_PLAY;
      announce('Playing. Turn the ring gently until each mote finds its hollow.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      audio.ensureStarted();
      if (screen === SCREEN_TITLE || screen === SCREEN_REST) beginNight();
    }
    if (actions & ACTION_RESTART && screen === SCREEN_REST) beginNight();
  }

  function step() {
    const events = world.step(STEP, input.turnDirection(), input.takeDragTurn());
    if (events & EVENT_SETTLE) {
      audio.chime(world.settleFrequency());
      audio.setQuietness(world.state.settledCount);
      const left = 8 - world.state.settledCount;
      announce(left === 0 ? 'The last mote is home. Breathe…' : `${world.state.settledCount} motes home, ${left} still drifting.`);
    }
    if (world.state.phase === 'breath') {
      audio.setBreath(world.breathScale(), world.state.breathPhase);
      screen = SCREEN_BREATH;
    } else if (events & EVENT_REST) {
      audio.hush();
      screen = SCREEN_REST;
      announce('Sleep well. The motes are home.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  // Leaving the tab pauses nothing — the night keeps no timer — but the hum holds its level.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.hush();
    else if (world.state.phase === 'breath') audio.setBreath(world.breathScale(), world.state.breathPhase);
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
