import { describe, it, expect } from 'vitest';
import {
  createMemoryAdapter,
  createLocalStorageAdapter,
  loadBest,
  saveBest,
  recordRun,
  formatTime,
  BEST_KEY,
  EMPTY_RECORD,
} from '../src/core/storage';

describe('storage adapter', () => {
  it('memory adapter round-trips values', () => {
    const a = createMemoryAdapter();
    expect(a.getItem('k')).toBeNull();
    a.setItem('k', 'v');
    expect(a.getItem('k')).toBe('v');
    a.removeItem('k');
    expect(a.getItem('k')).toBeNull();
  });

  it('loadBest returns empty record when nothing stored', () => {
    const a = createMemoryAdapter();
    expect(loadBest(a)).toEqual(EMPTY_RECORD);
  });

  it('loadBest survives corrupt JSON', () => {
    const a = createMemoryAdapter();
    a.setItem(BEST_KEY, 'not-json{');
    expect(loadBest(a)).toEqual(EMPTY_RECORD);
  });

  it('loadBest clamps/ignores malformed fields', () => {
    const a = createMemoryAdapter();
    a.setItem(BEST_KEY, JSON.stringify({ bestAccuracy: 'high', fastestSolveMs: 12, gamesPlayed: 3 }));
    const rec = loadBest(a);
    expect(rec.bestAccuracy).toBe(0);
    expect(rec.fastestSolveMs).toBe(12);
    expect(rec.gamesPlayed).toBe(3);
  });

  it('recordRun keeps best accuracy and increments gamesPlayed when won', () => {
    const a = createMemoryAdapter();
    let rec = recordRun(a, { accuracy: 0.8, won: true, elapsedMs: 5000 });
    expect(rec.bestAccuracy).toBe(0.8);
    expect(rec.gamesPlayed).toBe(1);
    expect(rec.fastestSolveMs).toBe(5000);
    rec = recordRun(a, { accuracy: 0.6, won: true, elapsedMs: 7000 });
    expect(rec.bestAccuracy).toBe(0.8);
    expect(rec.fastestSolveMs).toBe(5000);
    expect(rec.gamesPlayed).toBe(2);
    rec = recordRun(a, { accuracy: 0.95, won: false });
    expect(rec.bestAccuracy).toBe(0.95);
    expect(rec.gamesPlayed).toBe(2); // not won, no increment
  });

  it('recordRun clamps accuracy to [0,1]', () => {
    const a = createMemoryAdapter();
    const rec = recordRun(a, { accuracy: 1.7, won: false });
    expect(rec.bestAccuracy).toBe(1);
  });

  it('recordRun only updates fastestSolveMs when won and elapsedMs provided', () => {
    const a = createMemoryAdapter();
    recordRun(a, { accuracy: 0.9, won: true, elapsedMs: 3000 });
    const rec = recordRun(a, { accuracy: 0.9, won: true }); // no elapsedMs
    expect(rec.fastestSolveMs).toBe(3000);
    const rec2 = recordRun(a, { accuracy: 0.9, won: false, elapsedMs: 1000 });
    expect(rec2.fastestSolveMs).toBe(3000);
  });

  it('saveBest/loadBest round-trip', () => {
    const a = createMemoryAdapter();
    saveBest(a, { bestAccuracy: 0.77, fastestSolveMs: 1234, gamesPlayed: 5 });
    expect(loadBest(a)).toEqual({ bestAccuracy: 0.77, fastestSolveMs: 1234, gamesPlayed: 5 });
  });

  it('createLocalStorageAdapter falls back to memory when storage throws', () => {
    const throwing: Storage = {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
      clear: () => {},
      key: () => null,
      length: 0,
    };
    const a = createLocalStorageAdapter(throwing);
    expect(() => { a.setItem('x', 'y'); expect(a.getItem('x')).toBe('y'); }).not.toThrow();
  });

  it('formatTime renders m:ss', () => {
    expect(formatTime(null)).toBe('—');
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65_000)).toBe('1:05');
  });
});

describe('revertRun', () => {
  it('reverts the last recorded run and recomputes best record', async () => {
    const { revertRun } = await import('../src/core/storage');
    const a = createMemoryAdapter();
    recordRun(a, { accuracy: 0.8, won: true, elapsedMs: 5000 });
    recordRun(a, { accuracy: 0.9, won: true, elapsedMs: 3000 });
    let rec = loadBest(a);
    expect(rec.gamesPlayed).toBe(2);
    rec = revertRun(a);
    expect(rec.gamesPlayed).toBe(1);
    expect(rec.bestAccuracy).toBe(0.8);
    expect(rec.fastestSolveMs).toBe(5000);
  });

  it('revertRun on empty log returns empty record', async () => {
    const { revertRun } = await import('../src/core/storage');
    const a = createMemoryAdapter();
    expect(revertRun(a)).toEqual(EMPTY_RECORD);
  });
});
