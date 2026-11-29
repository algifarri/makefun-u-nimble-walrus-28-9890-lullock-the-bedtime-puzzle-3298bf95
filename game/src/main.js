// Lullock — the entry point: wires the puzzle, the renderer, the sound
// and the input together, runs the slow game loop, and stages the
// screenshot scenes when the page opens with ?shot=start|play|end.
// No network, no build step: the page is static files under game/.
import { CANVAS_H, CANVAS_W, VERSES } from './config.js';
import { makeBreath, resetBreath, updateBreath } from './breath.js';
import { bindInput } from './input.js';
import { beginSession, dimLevel, makePuzzle, PHASE_BREATH, PHASE_DONE, PHASE_PLAY, updatePuzzle } from './puzzle.js';
import { render } from './render.js';
import { SHOT_NAMES, stageShot } from './shots.js';
import { chime, breathSwell, makeSound, setVolume, startSound, toggleSound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const game = {
  puzzle: makePuzzle(20261129),
  breath: makeBreath(),
  sound: makeSound(),
  soundOn: true,
  breathFaded: false,
  time: 0,
  // The first gesture unlocks the audio graph (browsers require one).
  onGesture() {
    startSound(game.sound);
  },
  onBegin() {
    startSound(game.sound);
    beginSession(game.puzzle);
    setVolume(game.sound, 0, false);
  },
  onRestart() {
    startSound(game.sound);
    game.puzzle = makePuzzle(20261129);
    resetBreath(game.breath);
    game.breathFaded = false;
    game.soundOn = game.sound.on;
    beginSession(game.puzzle);
    setVolume(game.sound, 0, false);
  },
  onToggleSound() {
    game.soundOn = toggleSound(game.sound);
  },
  // Taps on the title / goodnight screens: the words themselves are the button.
  onScreenTap(event, el) {
    const rect = el.getBoundingClientRect();
    const y = (event.clientY - rect.top) * (el.height / rect.height);
    if (game.puzzle.phase === 'title' && y > 565 && y < 635) game.onBegin();
    else if (game.puzzle.phase === 'done' && y > 565 && y < 635) game.onRestart();
  },
};

bindInput(canvas, game);

// A staged screenshot: render one frozen frame and stop — no loop, no
// drift, so the screenshot is the same every time it is taken.
if (shot && SHOT_NAMES.includes(shot)) {
  const staged = stageShot(shot);
  game.puzzle = staged.puzzle;
  game.breath = staged.breath;
  game.time = staged.puzzle.time;
  render(ctx, game);
  document.title = `Lullock — ${shot}`;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.time += dt;
    const { puzzle, breath } = game;

    if (puzzle.phase === PHASE_PLAY) {
      const settled = updatePuzzle(puzzle, dt);
      if (settled === 'settled') {
        chime(game.sound);
        setVolume(game.sound, puzzle.settled, false);
      }
    } else if (puzzle.phase === PHASE_BREATH) {
      // The master gain fades to a whisper once, when the cue begins;
      // the breath swell then follows the circle, quietly, each frame.
      if (!game.breathFaded) {
        setVolume(game.sound, VERSES.length, true);
        game.breathFaded = true;
      }
      const cycle = breath.inSeconds + breath.outSeconds;
      const inCycle = breath.phaseTime % cycle;
      const phase = inCycle < breath.inSeconds
        ? inCycle / breath.inSeconds
        : 1 - (inCycle - breath.inSeconds) / breath.outSeconds;
      breathSwell(game.sound, phase);
      const done = updateBreath(breath, dt);
      if (done === 'done') {
        puzzle.phase = PHASE_DONE;
      }
    }

    render(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
