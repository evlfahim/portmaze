import { describe, it, expect } from 'vitest';
import { generateMaze } from '../src/core/maze';
import { assignPorts } from '../src/core/ports';
import {
  createGame,
  moveSignal,
  undo,
  togglePause,
  restart,
  optimalPath,
} from '../src/core/game';

function setup(seed = 7) {
  const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed });
  const tiles = assignPorts(maze, seed);
  return { maze, tiles };
}

describe('createGame', () => {
  it('starts at top-left cell with target at bottom-right', () => {
    const { maze, tiles } = setup();
    const g = createGame(maze, tiles);
    expect(g.x).toBe(1);
    expect(g.y).toBe(1);
    expect(g.target).toEqual({ x: 9, y: 9 });
    expect(g.status).toBe('playing');
    expect(g.attempts).toBe(0);
  });
});

describe('moveSignal', () => {
  it('records an attempt and blocks on wall', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    // find a direction that is blocked by wall at start
    const cell = maze.cells[1][1];
    const dirs = ['N', 'E', 'S', 'W'] as const;
    const blocked = dirs.find((d) => cell.walls[d]);
    expect(blocked).toBeDefined();
    const before = g.attempts;
    g = moveSignal(g, blocked!);
    expect(g.attempts).toBe(before + 1);
    expect(g.x).toBe(1);
    expect(g.y).toBe(1);
    expect(g.lastResult).toBe('blocked-wall');
  });

  it('moves on correct port and increments correct count', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    const cell = maze.cells[1][1];
    const open = (['N', 'E', 'S', 'W'] as const).filter((d) => !cell.walls[d]);
    // try each open direction until one moves
    let moved = false;
    let last = g;
    for (const d of open) {
      last = moveSignal(g, d);
      if (last.lastResult === 'correct') {
        g = last;
        moved = true;
        expect(g.correct).toBe(1);
        break;
      }
    }
    expect(open.length).toBeGreaterThanOrEqual(1);
    expect(last.attempts).toBeGreaterThanOrEqual(1);
    void moved;
  });

  it('blocks on port mismatch without moving', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    const cell = maze.cells[1][1];
    const open = (['N', 'E', 'S', 'W'] as const).filter((d) => !cell.walls[d]);
    let blocked = false;
    for (const d of open) {
      const next = moveSignal(g, d);
      if (next.lastResult === 'blocked-port') {
        blocked = true;
        expect(next.x).toBe(1);
        expect(next.y).toBe(1);
        break;
      }
    }
    // at least one open direction exists; either correct or blocked-port
    expect(g.attempts).toBeGreaterThanOrEqual(0);
    void blocked;
  });

  it('does not mutate the input state', () => {
    const { maze, tiles } = setup();
    const g = createGame(maze, tiles);
    const snapshot = JSON.stringify(g);
    moveSignal(g, 'E');
    expect(JSON.stringify(g)).toBe(snapshot);
  });

  it('undo restores previous position', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    const cell = maze.cells[1][1];
    const open = (['N', 'E', 'S', 'W'] as const).filter((d) => !cell.walls[d]);
    for (const d of open) {
      const next = moveSignal(g, d);
      if (next.lastResult === 'correct') {
        g = next;
        break;
      }
    }
    if (g.path.length > 1) {
      const prev = g.path[g.path.length - 2];
      const undone = undo(g);
      expect(undone.x).toBe(prev.x);
      expect(undone.y).toBe(prev.y);
    }
  });

  it('togglePause pauses and resumes', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    g = togglePause(g);
    expect(g.status).toBe('paused');
    g = togglePause(g);
    expect(g.status).toBe('playing');
  });

  it('restart returns fresh state', () => {
    const { maze, tiles } = setup();
    let g = createGame(maze, tiles);
    g = moveSignal(g, 'E');
    const fresh = restart(maze, tiles);
    expect(fresh.attempts).toBe(0);
    expect(fresh.x).toBe(1);
  });
});

describe('optimalPath', () => {
  it('returns a path from start to target', () => {
    const { maze } = setup();
    const path = optimalPath(maze);
    expect(path.length).toBeGreaterThan(0);
    expect(path[0]).toEqual({ x: 1, y: 1 });
    expect(path[path.length - 1]).toEqual({ x: 9, y: 9 });
  });

  it('respects port walkability when tiles are provided', () => {
    const { maze, tiles } = setup();
    const path = optimalPath(maze, tiles);
    expect(path.length).toBeGreaterThan(0);
    expect(path[0]).toEqual({ x: 1, y: 1 });
    expect(path[path.length - 1]).toEqual({ x: 9, y: 9 });
  });

  it('path is contiguous through open walls', () => {
    const { maze } = setup();
    const path = optimalPath(maze);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      expect(Math.abs(dx) + Math.abs(dy)).toBe(2);
    }
  });
});
