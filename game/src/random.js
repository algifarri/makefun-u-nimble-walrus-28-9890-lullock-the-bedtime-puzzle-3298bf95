// Lullock — a tiny seeded random generator (mulberry32) so the night sky,
// the fireflies and the staged screenshots are the same every time the
// app opens. No Math.random in the game: a screenshot must be reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from the seeded generator. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}
