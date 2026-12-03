import { describe, it, expect } from 'vitest';
import { keyToAction, tapDirection } from '../src/ui/input';
import { generateMaze } from '../src/core/maze';
import { assignPorts } from '../src/core/ports';
import { createGame } from '../src/core/game';
import { computeLayout } from '../src/ui/renderer';

describe('keyToAction', () => {
  it('maps arrows and WASD to moves', () => {
    expect(keyToAction('ArrowUp')).toEqual({ type: 'move', dir: 'N' });
    expect(keyToAction('ArrowDown')).toEqual({ type: 'move', dir: 'S' });
    expect(keyToAction('ArrowLeft')).toEqual({ type: 'move', dir: 'W' });
    expect(keyToAction('ArrowRight')).toEqual({ type: 'move', dir: 'E' });
    expect(keyToAction('w')).toEqual({ type: 'move', dir: 'N' });
    expect(keyToAction('d')).toEqual({ type: 'move', dir: 'E' });
  });
  it('maps control keys', () => {
    expect(keyToAction('z')).toEqual({ type: 'undo' });
    expect(keyToAction('r')).toEqual({ type: 'restart' });
    expect(keyToAction(' ')).toEqual({ type: 'pause' });
    expect(keyToAction('h')).toEqual({ type: 'hint' });
    expect(keyToAction('p')).toEqual({ type: 'pause' });
    expect(keyToAction('P')).toEqual({ type: 'pause' });
  });
  it('returns null for unmapped keys', () => {
    expect(keyToAction('x')).toBeNull();
    expect(keyToAction('Enter')).toBeNull();
  });
});

describe('tapDirection', () => {
  it('returns direction toward tapped cell', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 1 });
    const tiles = assignPorts(maze, 1);
    const state = createGame(maze, tiles);
    const layout = computeLayout(400, 400, 11, 11);
    // tap far right of signal
    const px = layout.mazeX + 9 * layout.cellSize;
    const py = layout.mazeY + 1.5 * layout.cellSize;
    expect(tapDirection(state, px, py, layout)).toBe('E');
    // tap far below
    const py2 = layout.mazeY + 9 * layout.cellSize;
    const px2 = layout.mazeX + 1.5 * layout.cellSize;
    expect(tapDirection(state, px2, py2, layout)).toBe('S');
  });
  it('returns null when tapping the signal cell', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 1 });
    const tiles = assignPorts(maze, 1);
    const state = createGame(maze, tiles);
    const layout = computeLayout(400, 400, 11, 11);
    const px = layout.mazeX + (state.x + 0.5) * layout.cellSize;
    const py = layout.mazeY + (state.y + 0.5) * layout.cellSize;
    expect(tapDirection(state, px, py, layout)).toBeNull();
  });
});
