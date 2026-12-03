// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as core from '../src/core/index';
import { App } from '../src/ui/app';
import { createMemoryAdapter } from '../src/core/storage';

describe('core plugin module', () => {
  it('exports the documented API surface', () => {
    for (const name of [
      'generateMaze', 'assignPorts', 'validatePort', 'createGame', 'moveSignal',
      'undo', 'togglePause', 'restart', 'optimalPath', 'computerSolve',
      'scoreRun', 'accuracy', 'gradeFor', 'loadSettings', 'saveSettings',
      'loadBest', 'saveBest', 'recordRun', 'formatTime', 'createMemoryAdapter',
      'createLocalStorageAdapter', 'normalizeSettings', 'isConnected',
    ]) {
      expect(typeof (core as Record<string, unknown>)[name]).toBe('function');
    }
  });

  it('runs a full game through the public API', () => {
    const maze = core.generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 7 });
    expect(core.isConnected(maze)).toBe(true);
    const tiles = core.assignPorts(maze, 7);
    let state = core.createGame(maze, tiles);
    const res = core.computerSolve(maze, tiles);
    for (const m of res.moves) state = core.moveSignal(state, m);
    const score = core.scoreRun(state);
    expect(score.attempts).toBeGreaterThan(0);
    expect(score.accuracy).toBeGreaterThanOrEqual(0);
    expect(score.accuracy).toBeLessThanOrEqual(1);
  });

  it('App accepts injected settings and onWin callback', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    let winScore: core.ScoreResult | null = null;
    const app = new App(root, {
      storage: createMemoryAdapter(),
      settings: { cols: 11, rows: 11, algorithm: 'dfs', seed: 3, difficulty: 'easy' },
      onWin: (s) => { winScore = s; },
      now: () => 1000,
    });
    app.mount();
    expect(app.getSettings().cols).toBe(11);
    expect(app.getState().maze.cols).toBe(11);
    app.destroy();
    root.remove();
  });
});
