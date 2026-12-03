import { createGame, moveSignal, optimalPath, type GameState } from './game';
import { cellAt } from './maze';
import type { Maze } from './maze';
import type { PortTile, Direction } from './ports';

export interface SolveResult {
  /** Sequence of moves the computer attempts (each is one attempt). */
  moves: Direction[];
  attempts: number;
  correct: number;
  won: boolean;
}

const DIRS: Direction[] = ['N', 'E', 'S', 'W'];

/**
 * Computer-solve: follow the BFS optimal path (ignoring ports); when the
 * path direction is blocked (wall or port mismatch), fall back to other open
 * directions. Returns the full sequence of attempts.
 */
export function computerSolve(maze: Maze, tiles: PortTile[], maxSteps = 2000): SolveResult {
  let state: GameState = createGame(maze, tiles);
  const path = optimalPath(maze);
  const moves: Direction[] = [];
  let guard = 0;

  while (state.status !== 'won' && guard++ < maxSteps) {
    const next = path[state.path.length];
    const candidates: Direction[] = [];
    if (next) {
      const dx = next.x - state.x;
      const dy = next.y - state.y;
      const dir: Direction | null =
        dx === 2 ? 'E' : dx === -2 ? 'W' : dy === 2 ? 'S' : dy === -2 ? 'N' : null;
      if (dir) candidates.push(dir);
    }
    const cell = cellAt(maze, state.x, state.y);
    if (cell) {
      for (const d of DIRS) {
        if (!cell.walls[d] && !candidates.includes(d)) candidates.push(d);
      }
    }
    if (!candidates.length) break;

    let progressed = false;
    for (const dir of candidates) {
      state = moveSignal(state, dir);
      moves.push(dir);
      if (state.lastResult === 'correct') {
        progressed = true;
        break;
      }
      // blocked: try next candidate
    }
    if (!progressed) break;
  }

  return { moves, attempts: state.attempts, correct: state.correct, won: state.status === 'won' };
}
