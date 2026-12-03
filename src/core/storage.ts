/**
 * Persistence adapter for best-accuracy / fastest-solve records.
 * Pure TypeScript, no DOM: the adapter is injected so tests can use an in-memory store.
 */

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BestRecord {
  /** Highest accuracy (0..1) ever achieved. */
  bestAccuracy: number;
  /** Fastest solve time in ms (only recorded for won games). */
  fastestSolveMs: number | null;
  /** Total games completed (won). */
  gamesPlayed: number;
}

export const BEST_KEY = 'portmaze.best.v1';

export const EMPTY_RECORD: BestRecord = { bestAccuracy: 0, fastestSolveMs: null, gamesPlayed: 0 };

/** In-memory adapter (used by tests and as a safe fallback). */
export function createMemoryAdapter(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/** Wrap a real Storage (e.g. window.localStorage). Falls back to memory if unavailable. */
export function createLocalStorageAdapter(storage?: Storage | null): StorageAdapter {
  const s = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!s) return createMemoryAdapter();
  try {
    // Probe availability (some environments throw on access).
    s.getItem('__portmaze_probe__');
    return {
      getItem: (k) => s.getItem(k),
      setItem: (k, v) => { s.setItem(k, v); },
      removeItem: (k) => { s.removeItem(k); },
    };
  } catch {
    return createMemoryAdapter();
  }
}

export function loadBest(adapter: StorageAdapter): BestRecord {
  try {
    const raw = adapter.getItem(BEST_KEY);
    if (!raw) return { ...EMPTY_RECORD };
    const parsed = JSON.parse(raw) as Partial<BestRecord>;
    return {
      bestAccuracy: typeof parsed.bestAccuracy === 'number' ? parsed.bestAccuracy : 0,
      fastestSolveMs: typeof parsed.fastestSolveMs === 'number' ? parsed.fastestSolveMs : null,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
    };
  } catch {
    return { ...EMPTY_RECORD };
  }
}

export function saveBest(adapter: StorageAdapter, record: BestRecord): void {
  try {
    adapter.setItem(BEST_KEY, JSON.stringify(record));
  } catch {
    // Storage full/blocked — ignore, persistence is best-effort.
  }
}

export interface RunResult {
  accuracy: number;
  won: boolean;
  /** Elapsed time in ms (only meaningful when won). */
  elapsedMs?: number;
}

/**
 * Merge a finished run into the stored record.
 * - bestAccuracy: max of previous and current.
 * - fastestSolveMs: min of previous and current (only when won).
 * - gamesPlayed: incremented when won.
 * Returns the updated record (also saved).
 */
export function recordRun(adapter: StorageAdapter, result: RunResult): BestRecord {
  const prev = loadBest(adapter);
  const next: BestRecord = {
    bestAccuracy: Math.max(prev.bestAccuracy, Math.max(0, Math.min(1, result.accuracy))),
    fastestSolveMs: prev.fastestSolveMs,
    gamesPlayed: prev.gamesPlayed,
  };
  if (result.won) {
    next.gamesPlayed = prev.gamesPlayed + 1;
    if (typeof result.elapsedMs === 'number' && result.elapsedMs >= 0) {
      next.fastestSolveMs =
        prev.fastestSolveMs === null ? result.elapsedMs : Math.min(prev.fastestSolveMs, result.elapsedMs);
    }
  }
  saveBest(adapter, next);
  return next;
}

export function formatTime(ms: number | null): string {
  if (ms === null || !isFinite(ms)) return '—';
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
