// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, play, breathing and goodnight.
//
// ?seed=N fixes the night's path. ?shot=start|play|late|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, EVENT_SETTLE, EVENT_TURN } from './puzzle.js';
import { soundLevel } from './dimming.js';
import { createSound } from './sound.js';
import { createBreathing } from './breathing.js';
import { ACTION_ROTATE, createInput } from './input.js';
import { SCREEN_BREATHING, SCREEN_GOODNIGHT, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle(createRandom(seed));
const breathing = createBreathing();
const sound = createSound();
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, { puzzle }, breathing);
  let painted = 0;
  function paint() {
    renderer.draw({ puzzle, screen: scene.screen, selection: scene.selection, breathing }, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let selection = { col: 1, row: 1 };
  let accumulator = 0;
  let last = performance.now();

  const input = createInput(canvas, {
    toField: (x, y) => renderer.toField(x, y),
    onPick: (x, y) => {
      sound.ensure();
      if (screen === SCREEN_TITLE) {
        startGame();
        return;
      }
      if (screen === SCREEN_GOODNIGHT) {
        restart();
        return;
      }
      if (screen !== SCREEN_PLAY) return;
      const tile = puzzle.tileAt(x, y);
      if (tile === null) return;
      selection = { col: tile.col, row: tile.row };
      turnSelected();
    },
  });

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    screen = SCREEN_PLAY;
    sound.ensure();
    sound.setLevel(soundLevel(puzzle.progress()));
    announce('Playing. Turn the night pieces until the moonbeam finds its way home.');
  }

  function restart() {
    puzzle.reset();
    breathing.state.done = false;
    breathing.state.active = false;
    selection = { col: 1, row: 1 };
    screen = SCREEN_PLAY;
    sound.setLevel(soundLevel(0));
    announce('A new night. Turn the pieces until the moonbeam finds its way home.');
  }

  function turnSelected() {
    const tile = puzzle.state.tiles.find((t) => t.col === selection.col && t.row === selection.row);
    if (!tile) return;
    if (puzzle.rotate(tile)) sound.tick();
  }

  function handleActions() {
    const actions = input.takeActions();
    const move = input.takeMove();
    if (screen === SCREEN_TITLE && (actions & ACTION_ROTATE)) {
      startGame();
      return;
    }
    if (screen === SCREEN_GOODNIGHT && (actions & ACTION_ROTATE)) {
      restart();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (move.dx !== 0 || move.dy !== 0) {
      selection = {
        col: Math.min(GRID.cols - 1, Math.max(0, selection.col + move.dx)),
        row: Math.min(GRID.rows - 1, Math.max(0, selection.row + move.dy)),
      };
    }
    if (actions & ACTION_ROTATE) turnSelected();
  }

  function step() {
    if (screen === SCREEN_PLAY) {
      const events = puzzle.step(STEP);
      if (events & EVENT_TURN) sound.setLevel(soundLevel(puzzle.progress()));
      if (events & EVENT_SETTLE) {
        sound.chime();
        announce(
          puzzle.done()
            ? 'The moonbeam is home. Breathe with the light.'
            : `${puzzle.state.settledCount} of 9 pieces settled. The room grows darker.`,
        );
        if (puzzle.done()) {
          screen = SCREEN_BREATHING;
          breathing.start();
        }
      }
    } else if (screen === SCREEN_BREATHING) {
      const wasPhaseChange = breathing.state.phaseChanged;
      breathing.step(STEP);
      if (breathing.state.phaseChanged && !wasPhaseChange) sound.breathSwell();
      breathing.state.phaseChanged = false;
      if (breathing.state.done) {
        screen = SCREEN_GOODNIGHT;
        announce('Goodnight. The moonbeam is home.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHING)) {
      step();
      accumulator -= STEP;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_GOODNIGHT) accumulator = 0;
    renderer.draw({ puzzle, screen, selection, breathing }, now / 1000);
  }

  // Debug hook for local play-testing: the live puzzle, breathing cue and screen.
  window.__lullock = {
    get screen() {
      return screen;
    },
    puzzle,
    breathing,
  };

  announce('Lullock, a bedtime puzzle. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
