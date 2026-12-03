import { describe, it, expect } from 'vitest';
import { generateMaze } from '../src/core/maze';
import { assignPorts } from '../src/core/ports';
import { createGame, moveSignal } from '../src/core/game';
import { computeLayout, renderGame, type Ctx2D } from '../src/ui/renderer';

function stubCtx(width: number, height: number): Ctx2D & { calls: string[] } {
  const calls: string[] = [];
  const ctx: any = {
    canvas: { width, height },
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    font: '', textAlign: 'left', textBaseline: 'alphabetic',
    fillRect: (...a: number[]) => { calls.push('fillRect'); },
    strokeRect: () => { calls.push('strokeRect'); },
    beginPath: () => {}, moveTo: () => {}, lineTo: () => {},
    arc: () => {}, closePath: () => {}, fill: () => {}, stroke: () => {},
    fillText: () => { calls.push('fillText'); },
    save: () => {}, restore: () => {}, translate: () => {}, rotate: () => {},
    scale: () => {},
    calls,
  };
  return ctx;
}

describe('renderer', () => {
  it('computeLayout centers maze and leaves HUD space', () => {
    const l = computeLayout(800, 600, 11, 11);
    expect(l.hudHeight).toBeGreaterThan(0);
    expect(l.mazeY).toBeGreaterThanOrEqual(l.hudHeight);
    expect(l.cellSize * 11).toBeLessThanOrEqual(800);
    expect(l.cellSize * 11).toBeLessThanOrEqual(600 - l.hudHeight);
  });

  it('renderGame draws without throwing and emits drawing calls', () => {
    const maze = generateMaze({ cols: 11, rows: 11, algorithm: 'dfs', seed: 7 });
    const tiles = assignPorts(maze, 7);
    let state = createGame(maze, tiles);
    state = moveSignal(state, 'E');
    const ctx = stubCtx(800, 600);
    renderGame(ctx, state, { hintPath: [{ x: 1, y: 1 }, { x: 3, y: 1 }] });
    expect(ctx.calls).toContain('fillRect');
    expect(ctx.calls).toContain('fillText');
  });

  it('renders a won game', () => {
    const maze = generateMaze({ cols: 7, rows: 7, algorithm: 'prim', seed: 3 });
    const tiles = assignPorts(maze, 3);
    const state = createGame(maze, tiles);
    const ctx = stubCtx(400, 400);
    expect(() => renderGame(ctx, state)).not.toThrow();
  });
});
