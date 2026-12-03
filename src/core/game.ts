import type { Maze } from './maze';
import { cellAt } from './maze';
import { OPPOSITE, validatePort, type Direction, type PortTile } from './ports';

export type GameStatus = 'playing' | 'paused' | 'won';

export interface GameState {
  maze: Maze;
  tiles: PortTile[];
  x: number;
  y: number;
  /** Side the signal last entered the current cell from (null at start). */
  incoming: Direction | null;
  attempts: number;
  correct: number;
  status: GameStatus;
  /** Path of cells visited (including start). */
  path: { x: number; y: number }[];
  /** Stack of prior states for undo. */
  history: GameState[];
  /** Target cell (bottom-right cell). */
  target: { x: number; y: number };
  /** Last move result for UI feedback. */
  lastResult: 'correct' | 'blocked-wall' | 'blocked-port' | 'ignored' | null;
}

const DELTA: Record<Direction, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -2 },
  E: { dx: 2, dy: 0 },
  S: { dx: 0, dy: 2 },
  W: { dx: -2, dy: 0 },
};

export function tileAt(tiles: PortTile[], x: number, y: number): PortTile | null {
  for (const t of tiles) if (t.x === x && t.y === y) return t;
  return null;
}

export function createGame(maze: Maze, tiles: PortTile[]): GameState {
  const start = { x: 1, y: 1 };
  const target = { x: maze.cols - 2, y: maze.rows - 2 };
  return {
    maze,
    tiles,
    x: start.x,
    y: start.y,
    incoming: null,
    attempts: 0,
    correct: 0,
    status: 'playing',
    path: [start],
    history: [],
    target,
    lastResult: null,
  };
}

function clone(state: GameState): GameState {
  return {
    ...state,
    path: [...state.path],
    history: [...state.history],
    target: { ...state.target },
  };
}

/**
 * Attempt to move the signal in `dir`. Returns a new state (input not mutated).
 * - Wall block: attempt recorded, no movement.
 * - Port mismatch: attempt recorded, no movement (signal blocked).
 * - Match: attempt recorded, correct++, signal moves.
 * - Win when the target cell is reached.
 */
export function moveSignal(state: GameState, dir: Direction): GameState {
  if (state.status !== 'playing') return { ...state, lastResult: 'ignored' };
  const d = DELTA[dir];
  const nx = state.x + d.dx;
  const ny = state.y + d.dy;
  const next = clone(state);
  next.history = [...state.history, clone(state)];
  next.attempts = state.attempts + 1;

  const cur = cellAt(state.maze, state.x, state.y);
  const targetCell = cellAt(state.maze, nx, ny);
  const wallBetween =
    !targetCell || (cur ? cur.walls[dir] : true);

  if (wallBetween) {
    next.lastResult = 'blocked-wall';
    return next;
  }

  const tile = tileAt(state.tiles, nx, ny);
  const incomingDir = OPPOSITE[dir]; // side the signal enters from
  if (!tile || !validatePort(tile, incomingDir)) {
    next.lastResult = 'blocked-port';
    return next;
  }

  next.x = nx;
  next.y = ny;
  next.incoming = incomingDir;
  next.correct = state.correct + 1;
  next.path = [...state.path, { x: nx, y: ny }];
  next.lastResult = 'correct';
  if (nx === state.target.x && ny === state.target.y) {
    next.status = 'won';
  }
  return next;
}

export function undo(state: GameState): GameState {
  if (!state.history.length) return state;
  const prev = state.history[state.history.length - 1];
  const restored = clone(prev);
  restored.history = state.history.slice(0, -1).map((s) => clone(s));
  restored.lastResult = 'ignored';
  return restored;
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'won') return state;
  const next = clone(state);
  next.status = state.status === 'paused' ? 'playing' : 'paused';
  return next;
}

export function restart(maze: Maze, tiles: PortTile[]): GameState {
  return createGame(maze, tiles);
}

/** BFS shortest path from start to target through open cells (ignores ports). */
export function optimalPath(maze: Maze): { x: number; y: number }[] {
  const start = { x: 1, y: 1 };
  const target = { x: maze.cols - 2, y: maze.rows - 2 };
  const key = (x: number, y: number) => `${x},${y}`;
  const prev = new Map<string, string | null>();
  const queue = [start];
  prev.set(key(start.x, start.y), null);
  const dirs: { dir: Direction; dx: number; dy: number }[] = [
    { dir: 'N', dx: 0, dy: -2 },
    { dir: 'E', dx: 2, dy: 0 },
    { dir: 'S', dx: 0, dy: 2 },
    { dir: 'W', dx: -2, dy: 0 },
  ];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === target.x && cur.y === target.y) break;
    const cell = cellAt(maze, cur.x, cur.y);
    if (!cell) continue;
    for (const { dir, dx, dy } of dirs) {
      if (cell.walls[dir]) continue;
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (prev.has(nk)) continue;
      if (!cellAt(maze, nx, ny)) continue;
      prev.set(nk, key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  const tk = key(target.x, target.y);
  if (!prev.has(tk)) return [];
  const path: { x: number; y: number }[] = [];
  let cur: string | null = tk;
  while (cur) {
    const [x, y] = cur.split(',').map(Number);
    path.unshift({ x, y });
    cur = prev.get(cur) ?? null;
  }
  return path;
}
