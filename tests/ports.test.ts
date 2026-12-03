import { describe, it, expect } from 'vitest';
import { generateMaze } from '../src/core/maze';
import { validatePort, exitDirection, assignPorts, tileAt, openSides, OPPOSITE } from '../src/core/ports';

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
