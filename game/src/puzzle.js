// The puzzle: one slow rotating board of night pieces. A hidden moonbeam path winds through
// the 3x3 board, one piece per cell; each piece carries the bend of the path where it passes.
// The player turns a piece a quarter turn at a time until its bend lines up with the path.
// A piece that lines up settles: it glows softly, locks, and the room grows a little darker.
// No score, no timer, no fail state — settling all nine pieces is the whole session.

import { GRID, ROTATE_SECONDS } from './config.js';

export const EDGE_TOP = 0;
export const EDGE_RIGHT = 1;
export const EDGE_BOTTOM = 2;
export const EDGE_LEFT = 3;

export const EVENT_SETTLE = 1;
export const EVENT_TURN = 2;

/** Rotate an edge label a quarter turn clockwise, `times` times. */
export function rotateEdge(edge, times) {
  return (edge + times) % 4;
}

/** The neighbour of (col, row) past `edge`, or null when the edge faces out of the board. */
function neighbour(col, row, edge) {
  if (edge === EDGE_TOP && row > 0) return [col, row - 1];
  if (edge === EDGE_RIGHT && col < GRID.cols - 1) return [col + 1, row];
  if (edge === EDGE_BOTTOM && row < GRID.rows - 1) return [col, row + 1];
  if (edge === EDGE_LEFT && col > 0) return [col - 1, row];
  return null;
}

/** The edge of (col, row) that faces (otherCol, otherRow). */
function edgeToward(col, row, otherCol, otherRow) {
  if (otherRow < row) return EDGE_TOP;
  if (otherCol > col) return EDGE_RIGHT;
  if (otherRow > row) return EDGE_BOTTOM;
  return EDGE_LEFT;
}

/** A border edge of a cell, for where the moonbeam enters or leaves the board. */
function borderEdge(col, row, random) {
  const open = [];
  if (row === 0) open.push(EDGE_TOP);
  if (col === GRID.cols - 1) open.push(EDGE_RIGHT);
  if (row === GRID.rows - 1) open.push(EDGE_BOTTOM);
  if (col === 0) open.push(EDGE_LEFT);
  return open[Math.floor(random() * open.length)];
}

/**
 * A random path that visits every cell exactly once: a shuffled depth-first walk from a
 * random start cell. The path is the moonbeam's route; each cell's bend is where it enters
 * and where it leaves.
 */
function randomPath(random) {
  const startCol = Math.floor(random() * GRID.cols);
  const startRow = Math.floor(random() * GRID.rows);
  const visited = new Set([`${startCol},${startRow}`]);
  const path = [[startCol, startRow]];
  const stack = [[startCol, startRow]];
  while (stack.length > 0) {
    const [col, row] = stack[stack.length - 1];
    const options = [];
    for (let edge = 0; edge < 4; edge += 1) {
      const next = neighbour(col, row, edge);
      if (next !== null && !visited.has(`${next[0]},${next[1]}`)) options.push(next);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = options[Math.floor(random() * options.length)];
    visited.add(`${next[0]},${next[1]}`);
    path.push(next);
    stack.push(next);
  }
  return path;
}

export function createPuzzle(random) {
  const tiles = [];
  for (let index = 0; index < GRID.cols * GRID.rows; index += 1) {
    tiles.push({
      col: 0, row: 0, inEdge: EDGE_TOP, outEdge: EDGE_BOTTOM,
      rotation: 0, displayAngle: 0, targetAngle: 0, turning: false,
      settled: false, role: 'middle', stars: [],
    });
  }
  const state = { tiles, settledCount: 0 };

  function reset() {
    const path = randomPath(random);
    for (let index = 0; index < path.length; index += 1) {
      const [col, row] = path[index];
      const tile = tiles[index];
      tile.col = col;
      tile.row = row;
      tile.role = index === 0 ? 'start' : index === path.length - 1 ? 'end' : 'middle';
      tile.inEdge = index === 0
        ? borderEdge(col, row, random)
        : edgeToward(col, row, path[index - 1][0], path[index - 1][1]);
      tile.outEdge = index === path.length - 1
        ? borderEdge(col, row, random)
        : edgeToward(col, row, path[index + 1][0], path[index + 1][1]);
      // Scramble: every piece starts one to three quarter turns away from home.
      tile.rotation = 1 + Math.floor(random() * 3);
      tile.displayAngle = tile.rotation * 90;
      tile.targetAngle = tile.displayAngle;
      tile.turning = false;
      tile.settled = false;
      tile.stars = [];
      const starCount = 1 + Math.floor(random() * 2);
      for (let s = 0; s < starCount; s += 1) {
        tile.stars.push({
          x: (random() - 0.5) * (GRID.tile - 44),
          y: (random() - 0.5) * (GRID.tile - 44),
          r: 1.5 + random() * 2,
        });
      }
    }
    state.settledCount = 0;
  }

  /** The board position of a tile, in field coordinates. */
  function tileCentre(tile) {
    return {
      x: GRID.x + tile.col * (GRID.tile + GRID.gap) + GRID.tile / 2,
      y: GRID.y + tile.row * (GRID.tile + GRID.gap) + GRID.tile / 2,
    };
  }

  /** The tile under a field point, or null. */
  function tileAt(x, y) {
    for (const tile of tiles) {
      const centre = tileCentre(tile);
      if (Math.abs(x - centre.x) <= GRID.tile / 2 && Math.abs(y - centre.y) <= GRID.tile / 2) return tile;
    }
    return null;
  }

  /** Turn a piece one quarter turn clockwise. A settled or still-turning piece waits. */
  function rotate(tile) {
    if (tile.settled || tile.turning) return false;
    tile.rotation = (tile.rotation + 1) % 4;
    tile.targetAngle = tile.displayAngle + 90;
    tile.turning = true;
    return true;
  }

  /**
   * One fixed step: turning pieces glide toward their new angle. A piece that arrives home
   * settles, and the event says so. Returns EVENT_SETTLE or EVENT_TURN, or 0.
   */
  function step(dt) {
    let events = 0;
    const speed = 90 / ROTATE_SECONDS;
    for (const tile of tiles) {
      if (!tile.turning) continue;
      tile.displayAngle = Math.min(tile.targetAngle, tile.displayAngle + speed * dt);
      if (tile.displayAngle >= tile.targetAngle) {
        tile.displayAngle = tile.targetAngle;
        tile.turning = false;
        events |= EVENT_TURN;
        if (tile.rotation === 0) {
          tile.settled = true;
          state.settledCount += 1;
          events |= EVENT_SETTLE;
        }
      }
    }
    return events;
  }

  /** Snap the first `count` pieces of the path home (for the staged screenshot scenes). */
  function settleUpTo(count) {
    for (let index = 0; index < Math.min(count, tiles.length); index += 1) {
      const tile = tiles[index];
      tile.rotation = 0;
      tile.displayAngle = 0;
      tile.targetAngle = 0;
      tile.turning = false;
      tile.settled = true;
    }
    state.settledCount = Math.min(count, tiles.length);
  }

  /** How far through the night the session is, 0 when nothing has settled, 1 when all have. */
  function progress() {
    return state.settledCount / tiles.length;
  }

  function done() {
    return state.settledCount === tiles.length;
  }

  reset();
  return { state, reset, tileCentre, tileAt, rotate, step, settleUpTo, progress, done };
}
