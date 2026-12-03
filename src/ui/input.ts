import type { GameState } from '../core/game';
import type { Direction } from '../core/ports';
import type { Layout } from './renderer';

export type InputAction =
  | { type: 'move'; dir: Direction }
  | { type: 'undo' }
  | { type: 'restart' }
  | { type: 'pause' }
  | { type: 'hint' }
  | { type: 'solve' };

const KEY_MAP: Record<string, InputAction> = {
  ArrowUp: { type: 'move', dir: 'N' },
  ArrowDown: { type: 'move', dir: 'S' },
  ArrowLeft: { type: 'move', dir: 'W' },
  ArrowRight: { type: 'move', dir: 'E' },
  w: { type: 'move', dir: 'N' },
  s: { type: 'move', dir: 'S' },
  a: { type: 'move', dir: 'W' },
  d: { type: 'move', dir: 'E' },
  W: { type: 'move', dir: 'N' },
  S: { type: 'move', dir: 'S' },
  A: { type: 'move', dir: 'W' },
  D: { type: 'move', dir: 'E' },
  z: { type: 'undo' },
  Z: { type: 'undo' },
  u: { type: 'undo' },
  U: { type: 'undo' },
  r: { type: 'restart' },
  R: { type: 'restart' },
  ' ': { type: 'pause' },
  Escape: { type: 'pause' },
  p: { type: 'pause' },
  P: { type: 'pause' },
  h: { type: 'hint' },
  H: { type: 'hint' },
  c: { type: 'solve' },
  C: { type: 'solve' },
};

/** Map a keyboard event key to an action, or null if unmapped. */
export function keyToAction(key: string): InputAction | null {
  return KEY_MAP[key] ?? null;
}

/**
 * Given a tap/click point in canvas-logical coordinates, return the direction
 * the signal should move toward the tapped cell (the axis with the larger
 * distance), or null if the tap is on the signal's own cell.
 */
export function tapDirection(
  state: GameState,
  px: number,
  py: number,
  layout: Layout,
): Direction | null {
  const cs = layout.cellSize;
  const cellX = Math.floor((px - layout.mazeX) / cs);
  const cellY = Math.floor((py - layout.mazeY) / cs);
  const dx = cellX - state.x;
  const dy = cellY - state.y;
  if (dx === 0 && dy === 0) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'E' : 'W';
  return dy > 0 ? 'S' : 'N';
}
