import { createRng, pick, type Rng } from './rng';
import type { Maze, Cell } from './maze';

export type Direction = 'N' | 'E' | 'S' | 'W';

export const DIRECTIONS: readonly Direction[] = ['N', 'E', 'S', 'W'];

export const OPPOSITE: Record<Direction, Direction> = { N: 'S', E: 'W', S: 'N', W: 'E' };

export interface PortTile {
  x: number;
  y: number;
  /** Side the signal must enter from for this tile to be walkable. */
  entry: Direction;
  /** Side the signal leaves through once the entry is validated. */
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

/** All sides of the cell that are open (no wall). */
export function openSides(cell: Cell): Direction[] {
  const out: Direction[] = [];
  for (const d of DIRECTIONS) if (!cell.walls[d]) out.push(d);
  return out;
}

/**
 * Assign entry/exit ports to every cell in the maze, deterministically from a
 * seed. Entry and exit are chosen from the cell's open sides; when a cell has
 * only one open side (dead end), exit equals entry (signal bounces back).
 */
export function assignPorts(maze: Maze, seed = 1): PortTile[] {
  const rng: Rng = createRng(seed ^ 0x9e3779b9);
  const tiles: PortTile[] = [];
  for (const row of maze.cells) {
    for (const cell of row) {
      if (!cell) continue;
      const open = openSides(cell);
      const entry = pick(rng, open);
      let exit: Direction;
      if (open.length >= 2) {
        const others = open.filter((d) => d !== entry);
        exit = pick(rng, others);
      } else {
        exit = entry;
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
