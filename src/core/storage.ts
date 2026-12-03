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
export const RUNS_KEY = 'portmaze.runs.v1';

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

function loadRuns(adapter: StorageAdapter): RunResult[] {
  try {
    const raw = adapter.getItem(RUNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((r) => r && typeof r.accuracy === 'number' && typeof r.won === 'boolean');
  } catch {
    return [];
  }
}

function saveRuns(adapter: StorageAdapter, runs: RunResult[]): void {
  try { adapter.setItem(RUNS_KEY, JSON.stringify(runs)); } catch { /* best-effort */ }
}

function recordFromRuns(runs: RunResult[]): BestRecord {
  let bestAccuracy = 0;
  let fastestSolveMs: number | null = null;
  let gamesPlayed = 0;
  for (const r of runs) {
    bestAccuracy = Math.max(bestAccuracy, Math.max(0, Math.min(1, r.accuracy)));
    if (r.won) {
      gamesPlayed++;
      if (typeof r.elapsedMs === 'number' && r.elapsedMs >= 0) {
        fastestSolveMs = fastestSolveMs === null ? r.elapsedMs : Math.min(fastestSolveMs, r.elapsedMs);
      }
    }
  }
  return { bestAccuracy, fastestSolveMs, gamesPlayed };
}

/**
 * Merge a finished run into the stored record.
 * - bestAccuracy: max of previous and current.
 * - fastestSolveMs: min of previous and current (only when won).
 * - gamesPlayed: incremented when won.
 * Returns the updated record (also saved).
 */
export function recordRun(adapter: StorageAdapter, result: RunResult): BestRecord {
  let runs = loadRuns(adapter);
  if (runs.length === 0) {
    // Legacy best record (pre-run-log): seed a synthetic run so revertRun
    // stays consistent.
    const prev = loadBest(adapter);
    if (prev.bestAccuracy > 0 || prev.gamesPlayed > 0) {
      runs = [{ accuracy: prev.bestAccuracy, won: prev.gamesPlayed > 0, elapsedMs: prev.fastestSolveMs ?? undefined }];
    }
  }
  runs.push({ accuracy: Math.max(0, Math.min(1, result.accuracy)), won: result.won, elapsedMs: result.elapsedMs });
  saveRuns(adapter, runs);
  const next = recordFromRuns(runs);
  saveBest(adapter, next);
  return next;
}

/**
 * Undo the most recently recorded run (e.g. after an undo-after-win).
 * Recomputes the best record from the run log. Returns the updated record.
 */
export function revertRun(adapter: StorageAdapter): BestRecord {
  const runs = loadRuns(adapter);
  runs.pop();
  saveRuns(adapter, runs);
  const next = recordFromRuns(runs);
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
