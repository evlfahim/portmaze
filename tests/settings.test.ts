import { describe, it, expect } from 'vitest';
import {
  clampOdd, normalizeSettings, settingsFromDifficulty, difficultyForSize,
  DEFAULT_SETTINGS, MIN_SIZE, MAX_SIZE, DIFFICULTY_PRESETS,
} from '../src/core/settings';

describe('settings', () => {
  it('clampOdd enforces odd range', () => {
    expect(clampOdd(10)).toBe(11);
    expect(clampOdd(12)).toBe(13);
    expect(clampOdd(99)).toBe(99);
    expect(clampOdd(101)).toBe(99);
    expect(clampOdd(5)).toBe(11);
  });

  it('difficulty presets are odd sizes', () => {
    for (const v of Object.values(DIFFICULTY_PRESETS)) {
      expect(v % 2).toBe(1);
      expect(v).toBeGreaterThanOrEqual(MIN_SIZE);
      expect(v).toBeLessThanOrEqual(MAX_SIZE);
    }
  });

  it('difficultyForSize maps ranges', () => {
    expect(difficultyForSize(11)).toBe('easy');
    expect(difficultyForSize(21)).toBe('medium');
    expect(difficultyForSize(41)).toBe('hard');
  });

  it('settingsFromDifficulty builds square odd dims', () => {
    const s = settingsFromDifficulty('hard', 'prim', 7);
    expect(s.cols).toBe(41);
    expect(s.rows).toBe(41);
    expect(s.algorithm).toBe('prim');
    expect(s.seed).toBe(7);
  });

  it('normalizeSettings fills defaults and clamps', () => {
    const s = normalizeSettings({ cols: 20, rows: 100, algorithm: 'bogus' as never });
    expect(s.cols).toBe(21);
    expect(s.rows).toBe(99);
    expect(s.algorithm).toBe('dfs');
    expect(s.difficulty).toBe('medium');
  });

  it('default settings are valid', () => {
    const s = normalizeSettings(DEFAULT_SETTINGS);
    expect(s.cols % 2).toBe(1);
    expect(s.rows % 2).toBe(1);
  });
});
