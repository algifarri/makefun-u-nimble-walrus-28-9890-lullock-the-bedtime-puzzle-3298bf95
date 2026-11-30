# Lullock — a bedtime puzzle

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/algifarri/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/algifarri/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An original bedtime puzzle game for the [make.fun bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95). One slow session: turn the nine night pieces until the hidden moonbeam winds its way home — from the little crescent moon to the sleeping lantern. Each piece that settles dims the room a little and quiets the soft hum a little more, until the night is dark and still. Then the session closes on three slow breaths — four seconds in, six seconds out — and a goodnight.

No score, no timer, no fail state, no fast action. The whole point is winding down.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — the game runs fully offline, no network requests, no libraries.

- **Click a piece** to turn it a quarter turn (it glides, slowly, never snaps)
- **← → ↑ ↓** choose a piece, **R** or **Space** turns the chosen piece
- A piece that lines up with the moonbeam settles with a soft chime and locks in place
- Settle all nine and the breathing cue begins; press Space afterwards to drift again

The sound is gentle WebAudio tones made on the spot (a low two-note pad, a tick, a chime) — it starts on your first click or keypress and fades as the room dims.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — playfield, palette, timings
- `game/src/random.js` — seeded random generator
- `game/src/puzzle.js` — the moonbeam path, the nine pieces, turning and settling
- `game/src/dimming.js` — progress into darkness, quiet and starlight
- `game/src/sound.js` — synthesised WebAudio pad, ticks and chimes (no audio files)
- `game/src/breathing.js` — the closing breathing cue (4s in / 6s out, 3 breaths)
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — canvas drawing: night sky, pieces, moonbeam, breathing orb
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|late|end`)
- `game/src/main.js` — entry point, fixed-timestep loop, screen states
- `main.ts` — the make.fun hand-in program (writes `game/`, `screenshots/`, `dossier.json`)
- `screenshots/` — real renders of the game's own code
