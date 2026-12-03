import { describe, it, expect } from 'vitest';
import { generateMaze } from '../src/core/maze';
import { validatePort, exitDirection, assignPorts, tileAt, openSides, OPPOSITE } from '../src/core/ports';
import { optimalPathWithPorts } from '../src/core/game';

describe('validatePort', () => {
  it('accepts matching incoming direction', () => {
    expect(validatePort({ x: 1, y: 1, entry: 'W', exit: 'E' }, 'W')).toBe(true);
  });
  it('rejects mismatched incoming direction', () => {
    expect(validatePort({ x: 1, y: 1, entry: 'W', exit: 'E' }, 'N')).toBe(false);
    expect(validatePort({ x: 1, y: 1, entry: 'W', exit: 'E' }, 'S')).toBe(false);
    expect(validatePort({ x: 1, y: 1, entry: 'W', exit: 'E' }, 'E')).toBe(false);
  });
  it('exitDirection returns the exit side', () => {
    expect(exitDirection({ x: 1, y: 1, entry: 'W', exit: 'E' })).toBe('E');
  });
  it('OPPOSITE is an involution', () => {
    for (const d of ['N', 'E', 'S', 'W'] as const) expect(OPPOSITE[OPPOSITE[d]]).toBe(d);
  });
});

describe('assignPorts', () => {
  it('assigns a port tile to every cell', () => {
    const maze = generateMaze({ cols: 7, rows: 7, algorithm: 'dfs', seed: 42 });
    const tiles = assignPorts(maze, 42);
    let cellCount = 0;
    for (const row of maze.cells) for (const c of row) if (c) cellCount++;
    expect(tiles.length).toBe(cellCount);
  });
  it('entry and exit are open sides of the cell', () => {
    const maze = generateMaze({ cols: 9, rows: 9, algorithm: 'prim', seed: 7 });
    const tiles = assignPorts(maze, 7);
    for (const t of tiles) {
      const cell = maze.cells[t.y][t.x];
      const open = openSides(cell);
      expect(open).toContain(t.entry);
      expect(open).toContain(t.exit);
    }
  });
  it('is deterministic for the same seed', () => {
    const maze = generateMaze({ cols: 7, rows: 7, algorithm: 'dfs', seed: 99 });
    expect(assignPorts(maze, 5)).toEqual(assignPorts(maze, 5));
  });
  it('tileAt finds tiles by coordinate', () => {
    const maze = generateMaze({ cols: 5, rows: 5, algorithm: 'dfs', seed: 1 });
    const tiles = assignPorts(maze, 1);
    const t = tiles[0];
    expect(tileAt(tiles, t.x, t.y)).toEqual(t);
    expect(tileAt(tiles, 0, 0)).toBeNull();
  });
});

describe('solvability guarantee', () => {
  it('every maze has a port-valid path from start to target', () => {
    for (const algorithm of ['dfs', 'prim', 'recursive-division'] as const) {
      for (let seed = 1; seed <= 10; seed++) {
        const maze = generateMaze({ cols: 11, rows: 11, algorithm, seed });
        const tiles = assignPorts(maze, seed);
        const path = optimalPathWithPorts(maze, tiles);
        expect(path.length).toBeGreaterThan(0);
        expect(path[0]).toEqual({ x: 1, y: 1 });
        expect(path[path.length - 1]).toEqual({ x: 9, y: 9 });
      }
    }
  });

  it('path cells have entry/exit constrained to the path direction', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 7 });
    const tiles = assignPorts(maze, 7);
    const path = optimalPathWithPorts(maze, tiles);
    for (let i = 0; i < path.length; i++) {
      const t = tiles.find((x) => x.x === path[i].x && x.y === path[i].y)!;
      if (i > 0) {
        const prev = path[i - 1];
        const dir = path[i].x > prev.x ? 'E' : path[i].x < prev.x ? 'W' : path[i].y > prev.y ? 'S' : 'N';
        expect(t.entry).toBe(OPPOSITE[dir]);
      }
      if (i < path.length - 1) {
        const next = path[i + 1];
        const dir = next.x > path[i].x ? 'E' : next.x < path[i].x ? 'W' : next.y > path[i].y ? 'S' : 'N';
        expect(t.exit).toBe(dir);
      }
    }
  });
});
