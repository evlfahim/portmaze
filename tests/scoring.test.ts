import { describe, it, expect } from 'vitest';
import { accuracy, gradeFor, scoreRun, GRADE_THRESHOLDS } from '../src/core/scoring';
import { generateMaze } from '../src/core/maze';
import { assignPorts } from '../src/core/ports';
import { createGame, moveSignal } from '../src/core/game';

describe('accuracy', () => {
  it('returns 0 with no attempts', () => {
    expect(accuracy(0, 0)).toBe(0);
  });
  it('computes correct/attempts', () => {
    expect(accuracy(3, 4)).toBeCloseTo(0.75);
    expect(accuracy(1, 1)).toBe(1);
  });
  it('clamps to [0,1]', () => {
    expect(accuracy(5, 4)).toBe(1);
    expect(accuracy(-1, 4)).toBe(0);
  });
});

describe('gradeFor', () => {
  it('maps boundaries correctly', () => {
    expect(gradeFor(0.95)).toBe('S');
    expect(gradeFor(0.85)).toBe('A');
    expect(gradeFor(0.7)).toBe('B');
    expect(gradeFor(0.55)).toBe('C');
    expect(gradeFor(0.4)).toBe('D');
    expect(gradeFor(0.39)).toBe('F');
    expect(gradeFor(0)).toBe('F');
  });
  it('thresholds are descending', () => {
    for (let i = 1; i < GRADE_THRESHOLDS.length; i++) {
      expect(GRADE_THRESHOLDS[i - 1].min).toBeGreaterThan(GRADE_THRESHOLDS[i].min);
    }
  });
});

describe('scoreRun', () => {
  it('scores a fresh game', () => {
    const maze = generateMaze({ cols: 7, rows: 7, algorithm: 'dfs', seed: 1 });
    const tiles = assignPorts(maze, 1);
    const s = createGame(maze, tiles);
    const r = scoreRun(s);
    expect(r.accuracy).toBe(0);
    expect(r.grade).toBe('F');
    expect(r.won).toBe(false);
    expect(r.moves).toBe(0);
  });

  it('scores a game with moves', () => {
    const maze = generateMaze({ cols: 7, rows: 7, algorithm: 'dfs', seed: 1 });
    const tiles = assignPorts(maze, 1);
    let s = createGame(maze, tiles);
    s = moveSignal(s, 'E');
    s = moveSignal(s, 'E');
    const r = scoreRun(s);
    expect(r.attempts).toBe(2);
    expect(r.accuracy).toBeCloseTo(r.correct / 2);
    expect(r.grade).toBe(gradeFor(r.accuracy));
  });
});
