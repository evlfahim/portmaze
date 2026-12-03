import type { Maze } from './maze';
import { cellAt, bfsPath } from './maze';
import { OPPOSITE, validatePort, exitAllows, type Direction, type PortTile } from './ports';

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
  lastResult: 'correct' | 'blocked-wall' | 'blocked-port' | 'blocked-exit' | 'ignored' | null;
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

  // Exit port of the *current* cell constrains which directions the signal may
  // leave through. The target cell is exempt (reaching it wins).
  const curTile = tileAt(state.tiles, state.x, state.y);
  const isTarget = nx === state.target.x && ny === state.target.y;
  if (!isTarget && curTile && !exitAllows(curTile, dir)) {
    next.lastResult = 'blocked-exit';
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

/**
 * BFS shortest path from start to target. When `tiles` are provided, the path
 * respects port walkability (entry/exit ports); otherwise it ignores ports.
 */
export function optimalPath(maze: Maze, tiles?: PortTile[]): { x: number; y: number }[] {
  if (tiles) return optimalPathWithPorts(maze, tiles);
  return bfsPath(maze);
}

/**
 * BFS shortest path from start to target that respects port walkability:
 * a cell is entered only from its entry side, and left only through its exit
 * side. Returns [] when no port-valid path exists.
 */
export function optimalPathWithPorts(maze: Maze, tiles: PortTile[]): { x: number; y: number }[] {
  const start = { x: 1, y: 1 };
  const target = { x: maze.cols - 2, y: maze.rows - 2 };
  const key = (x: number, y: number, incoming: Direction | null) => `${x},${y},${incoming ?? 'start'}`;
  const prev = new Map<string, string | null>();
  const queue: { x: number; y: number; incoming: Direction | null }[] = [{ x: start.x, y: start.y, incoming: null }];
  prev.set(key(start.x, start.y, null), null);
  const dirs: { dir: Direction; dx: number; dy: number }[] = [
    { dir: 'N', dx: 0, dy: -2 },
    { dir: 'E', dx: 2, dy: 0 },
    { dir: 'S', dx: 0, dy: 2 },
    { dir: 'W', dx: -2, dy: 0 },
  ];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.x === target.x && cur.y === target.y) {
      // reconstruct
      const path: { x: number; y: number }[] = [];
      let k: string | null = key(cur.x, cur.y, cur.incoming);
      while (k) {
        const [x, y] = k.split(',').map(Number);
        path.unshift({ x, y });
        const p = prev.get(k);
        if (!p) break;
        k = p;
      }
      return path;
    }
    const cell = cellAt(maze, cur.x, cur.y);
    if (!cell) continue;
    const curTile = tileAt(tiles, cur.x, cur.y);
    for (const { dir, dx, dy } of dirs) {
      if (cell.walls[dir]) continue;
      // exit port of current cell must allow this direction (target exempt)
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const isTarget = nx === target.x && ny === target.y;
      if (!isTarget && curTile && !exitAllows(curTile, dir)) continue;
      const next = cellAt(maze, nx, ny);
      if (!next) continue;
      const nextTile = tileAt(tiles, nx, ny);
      if (!nextTile) continue;
      const incomingDir = OPPOSITE[dir];
      if (!validatePort(nextTile, incomingDir)) continue;
      const nk = key(nx, ny, incomingDir);
      if (prev.has(nk)) continue;
      prev.set(nk, key(cur.x, cur.y, cur.incoming));
      queue.push({ x: nx, y: ny, incoming: incomingDir });
    }
  }
  return [];
}
