import { createGame, moveSignal, optimalPathWithPorts, type GameState } from './game';
import { cellAt } from './maze';
import type { Maze } from './maze';
import type { PortTile, Direction } from './ports';

export interface SolveResult {
  /** Sequence of moves the computer attempts (each is one attempt). */
  moves: Direction[];
  attempts: number;
  correct: number;
  won: boolean;
  /** True when the solve ended because it hit maxSteps without winning. */
  truncated: boolean;
}

const DIRS: Direction[] = ['N', 'E', 'S', 'W'];

/**
 * Computer-solve: follow the port-aware BFS optimal path; when the path
 * direction is blocked (wall, entry or exit port mismatch), fall back to other
 * open directions. Bounded by maxSteps; returns won=false with truncated=true
 * when the bound is hit.
 */
export function computerSolve(maze: Maze, tiles: PortTile[], maxSteps = 500): SolveResult {
  let state: GameState = createGame(maze, tiles);
  const path = optimalPathWithPorts(maze, tiles);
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

  const won = state.status === 'won';
  return { moves, attempts: state.attempts, correct: state.correct, won, truncated: !won && guard >= maxSteps };
}
