import { describe, it, expect } from 'vitest';
import { generateMaze } from '../src/core/maze';
import { assignPorts } from '../src/core/ports';
import { computerSolve } from '../src/core/solve';
import { scoreRun } from '../src/core/scoring';
import { createGame, moveSignal } from '../src/core/game';

describe('computerSolve', () => {
  it('returns a solve result with attempts and correct counts', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 7 });
    const tiles = assignPorts(maze, 7);
    const res = computerSolve(maze, tiles);
    expect(res.attempts).toBeGreaterThan(0);
    expect(res.correct).toBeLessThanOrEqual(res.attempts);
    expect(res.moves.length).toBe(res.attempts);
  });

  it('is deterministic for the same seed', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'prim', seed: 99 });
    const tiles = assignPorts(maze, 99);
    const a = computerSolve(maze, tiles);
    const b = computerSolve(maze, tiles);
    expect(a.moves).toEqual(b.moves);
    expect(a.attempts).toBe(b.attempts);
  });

  it('replays moves through moveSignal and reaches the same state', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'recursive-division', seed: 5 });
    const tiles = assignPorts(maze, 5);
    const res = computerSolve(maze, tiles);
    let state = createGame(maze, tiles);
    for (const m of res.moves) state = moveSignal(state, m);
    expect(state.attempts).toBe(res.attempts);
    expect(state.correct).toBe(res.correct);
    expect(state.status === 'won').toBe(res.won);
  });

  it('produces a score with a grade', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 3 });
    const tiles = assignPorts(maze, 3);
    const res = computerSolve(maze, tiles);
    const state = createGame(maze, tiles);
    let s = state;
    for (const m of res.moves) s = moveSignal(s, m);
    const score = scoreRun(s);
    expect(score.accuracy).toBeGreaterThanOrEqual(0);
    expect(score.accuracy).toBeLessThanOrEqual(1);
    expect(['S','A','B','C','D','F']).toContain(score.grade);
  });
});
