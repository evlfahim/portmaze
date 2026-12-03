import { describe, it, expect } from 'vitest';
import { generateMaze, isConnected, type Algorithm } from '../src/core/maze';

const algorithms: Algorithm[] = ['dfs', 'prim', 'recursive-division'];

describe('generateMaze', () => {
  it('rejects even dimensions', () => {
    expect(() => generateMaze({ cols: 10, rows: 11 })).toThrow();
    expect(() => generateMaze({ cols: 11, rows: 10 })).toThrow();
  });
  it('rejects dimensions < 3', () => {
    expect(() => generateMaze({ cols: 1, rows: 5 })).toThrow();
  });
  for (const algo of algorithms) {
    it(`produces a connected maze with ${algo}`, () => {
      for (const seed of [1, 42, 1337]) {
        const m = generateMaze({ cols: 11, rows: 11, algorithm: algo, seed });
        expect(isConnected(m)).toBe(true);
      }
    });
    it(`is deterministic for ${algo}`, () => {
      const a = generateMaze({ cols: 9, rows: 9, algorithm: algo, seed: 7 });
      const b = generateMaze({ cols: 9, rows: 9, algorithm: algo, seed: 7 });
      expect(JSON.stringify(a.cells)).toBe(JSON.stringify(b.cells));
    });
    it(`varies across seeds for ${algo}`, () => {
      const a = generateMaze({ cols: 11, rows: 11, algorithm: algo, seed: 1 });
      const b = generateMaze({ cols: 11, rows: 11, algorithm: algo, seed: 2 });
      expect(JSON.stringify(a.cells)).not.toBe(JSON.stringify(b.cells));
    });
  }
  it('supports odd dimensions up to 99', () => {
    const m = generateMaze({ cols: 99, rows: 99, algorithm: 'dfs', seed: 5 });
    expect(m.cols).toBe(99);
    expect(isConnected(m)).toBe(true);
  });
});
