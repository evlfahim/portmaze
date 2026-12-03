import type { Algorithm } from './maze';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Settings {
  difficulty: Difficulty;
  cols: number;
  rows: number;
  algorithm: Algorithm;
  seed: number;
}

export const MIN_SIZE = 11;
export const MAX_SIZE = 99;
export const ALGORITHMS: readonly Algorithm[] = ['dfs', 'prim', 'recursive-division'];

export const DIFFICULTY_PRESETS: Record<Difficulty, number> = {
  easy: 11,
  medium: 21,
  hard: 41,
};

export const DEFAULT_SETTINGS: Settings = {
  difficulty: 'medium',
  cols: 21,
  rows: 21,
  algorithm: 'dfs',
  seed: 42,
};

export function clampOdd(n: number, min = MIN_SIZE, max = MAX_SIZE): number {
  const clamped = Math.min(max, Math.max(min, Math.round(n)));
  const odd = clamped % 2 === 0 ? clamped + 1 : clamped;
  return Math.min(max, odd);
}

export function difficultyForSize(size: number): Difficulty {
  if (size <= 15) return 'easy';
  if (size <= 31) return 'medium';
  return 'hard';
}

export function settingsFromDifficulty(difficulty: Difficulty, algorithm: Algorithm, seed: number): Settings {
  const size = DIFFICULTY_PRESETS[difficulty];
  return { difficulty, cols: size, rows: size, algorithm, seed };
}

export function normalizeSettings(s: Partial<Settings>): Settings {
  const difficulty = s.difficulty && s.difficulty in DIFFICULTY_PRESETS ? s.difficulty : 'medium';
  const algorithm = ALGORITHMS.includes(s.algorithm as Algorithm) ? (s.algorithm as Algorithm) : 'dfs';
  const cols = clampOdd(s.cols ?? DIFFICULTY_PRESETS[difficulty]);
  const rows = clampOdd(s.rows ?? DIFFICULTY_PRESETS[difficulty]);
  const seed = Number.isInteger(s.seed) ? (s.seed as number) : 42;
  return { difficulty, cols, rows, algorithm, seed };
}

export function settingsLabel(s: Settings): string {
  return `${s.difficulty} · ${s.cols}×${s.rows} · ${s.algorithm}`;
}

export const SETTINGS_KEY = 'portmaze.settings.v1';

export interface SettingsStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadSettings(storage: SettingsStorage): Settings {
  try {
    const raw = storage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return normalizeSettings(JSON.parse(raw) as Partial<Settings>);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage: SettingsStorage, s: Settings): void {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(normalizeSettings(s)));
  } catch {
    // best-effort
  }
}
