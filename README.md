# Lullock — a slow puzzle for quiet nights

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/algifarri/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/algifarri/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a complete, original, playable web app: one slow rotating puzzle that
gradually dims and quiets, ending on a short breathing cue. There is no score, no
timer, no fail state and no fast action — the whole point is a calm wind down for
an adult who plays to switch off.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

Eight motes drift on a ring around the moon, each with a hollow of its own colour
waiting on the still outer circle. Turn the ring — arrow keys, A/D, or drag — gently,
until a mote meets its hollow. It settles with a soft chime, the night dims a little
and the hum quiets a little. When the last mote is home, the session closes on three
slow breaths: breathe in for four seconds, out for six. Then sleep well.

## The session, in four pictures

1. **The opening** — dusk, the ring bright, eight motes drifting.
2. **Midnight's middle** — three motes home, the sky half dimmed.
3. **Nearly home** — seven motes settled, one drifting, the night nearly dark.
4. **The breathing cue** — the circle wide on "breathe in…".

## Notes

- Static files only: no build step, no network request, no library. All art is drawn
  on canvas and all sound is synthesized live with WebAudio.
- Keyboard and mouse: arrows / A / D to turn, drag to turn, Space or click to begin,
  R to begin another quiet night after rest.
- Built for the [Lullock bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
  on make.fun.
