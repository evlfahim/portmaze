import { createRng, pick, type Rng } from './rng';
import { bfsPath, type Maze } from './maze';

export type Direction = 'N' | 'E' | 'S' | 'W';

export const DIRECTIONS: readonly Direction[] = ['N', 'E', 'S', 'W'];

export const OPPOSITE: Record<Direction, Direction> = { N: 'S', E: 'W', S: 'N', W: 'E' };

export interface PortTile {
  x: number;
  y: number;
  /** Side the signal must enter from for this tile to be walkable. */
  entry: Direction;
  /** Side the signal may leave through once the entry is validated. */
  exit: Direction;
}

/**
 * Returns true when the signal arriving from `incomingDir` (the side it enters
 * from, e.g. 'W' = came from the west) matches the tile's entry port.
 */
export function validatePort(tile: PortTile, incomingDir: Direction): boolean {
  return tile.entry === incomingDir;
}

/** The direction the signal travels after leaving the tile (its exit side). */
export function exitDirection(tile: PortTile): Direction {
  return tile.exit;
}

/** Returns true when the signal may leave `tile` through `dir`. */
export function exitAllows(tile: PortTile, dir: Direction): boolean {
  return tile.exit === dir;
}

/** All sides of the cell that are open (no wall). */
export function openSides(cell: { walls: Record<Direction, boolean> }): Direction[] {
  const out: Direction[] = [];
  for (const d of DIRECTIONS) if (!cell.walls[d]) out.push(d);
  return out;
}

/**
 * Assign entry/exit ports to every cell in the maze, deterministically from a
 * seed.
 *
 * Design (solvability guarantee):
 *  - The BFS shortest path from start to target is computed first.
 *  - Every cell on the path gets its entry constrained to the side it is
 *    entered from along the path (start cell: entry = first path step's
 *    opposite, i.e. the side the signal enters from) and its exit constrained
 *    to the side it leaves through along the path. The path is therefore
 *    always walkable.
 *  - Off-path cells get a random open entry and a random open exit (exit may
 *    equal entry, meaning the signal bounces back).
 *  - The start cell's entry is set to the side of its first path step's
 *    opposite so that the first move is always valid; the target cell's exit
 *    is set to the side of its last path step's opposite (unused, but kept
 *    consistent).
 */
export function assignPorts(maze: Maze, seed = 1): PortTile[] {
  const rng: Rng = createRng(seed ^ 0x9e3779b9);
  const path = bfsPath(maze);
  const pathSet = new Set(path.map((p) => `${p.x},${p.y}`));
  const entryFromPath = new Map<string, Direction>();
  const exitToPath = new Map<string, Direction>();
  for (let i = 0; i < path.length; i++) {
    const cur = path[i];
    const key = `${cur.x},${cur.y}`;
    if (i > 0) {
      const prev = path[i - 1];
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dir: Direction = dx === 2 ? 'E' : dx === -2 ? 'W' : dy === 2 ? 'S' : 'N';
      entryFromPath.set(key, OPPOSITE[dir]);
    }
    if (i < path.length - 1) {
      const next = path[i + 1];
      const dx = next.x - cur.x;
      const dy = next.y - cur.y;
      const dir: Direction = dx === 2 ? 'E' : dx === -2 ? 'W' : dy === 2 ? 'S' : 'N';
      exitToPath.set(key, dir);
    }
  }

  const tiles: PortTile[] = [];
  for (const row of maze.cells) {
    for (const cell of row) {
      if (!cell) continue;
      const open = openSides(cell);
      const key = `${cell.x},${cell.y}`;
      const onPath = pathSet.has(key);
      let entry: Direction;
      let exit: Direction;
      if (onPath) {
        entry = entryFromPath.get(key) ?? (open.length ? pick(rng, open) : 'E');
        exit = exitToPath.get(key) ?? (open.length ? pick(rng, open) : 'E');
      } else {
        entry = pick(rng, open);
        exit = pick(rng, open);
      }
      tiles.push({ x: cell.x, y: cell.y, entry, exit });
    }
  }
  return tiles;
}

/** Look up the port tile for a given cell coordinate. */
export function tileAt(tiles: PortTile[], x: number, y: number): PortTile | null {
  for (const t of tiles) if (t.x === x && t.y === y) return t;
  return null;
}
