import type { GameState } from './game';

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export interface ScoreResult {
  /** Correct port connections / total attempts (0..1). 0 when no attempts. */
  accuracy: number;
  attempts: number;
  correct: number;
  grade: Grade;
  /** Cells visited beyond the start (moves made). */
  moves: number;
  /** Efficiency: correct moves / attempts (same as accuracy). */
  efficiency: number;
  won: boolean;
}

/** Accuracy = correct ports / total attempts. Returns 0 when no attempts. */
export function accuracy(correct: number, attempts: number): number {
  if (attempts <= 0) return 0;
  return Math.max(0, Math.min(1, correct / attempts));
}

/** Map an accuracy (0..1) to a letter grade. */
export function gradeFor(acc: number): Grade {
  if (acc >= 0.95) return 'S';
  if (acc >= 0.85) return 'A';
  if (acc >= 0.7) return 'B';
  if (acc >= 0.55) return 'C';
  if (acc >= 0.4) return 'D';
  return 'F';
}

/** Compute the full score for a finished (or in-progress) game. */
export function scoreRun(state: GameState): ScoreResult {
  const acc = accuracy(state.correct, state.attempts);
  return {
    accuracy: acc,
    attempts: state.attempts,
    correct: state.correct,
    grade: gradeFor(acc),
    moves: Math.max(0, state.path.length - 1),
    efficiency: acc,
    won: state.status === 'won',
  };
}

/** Grade thresholds, exported for UI display. */
export const GRADE_THRESHOLDS: { grade: Grade; min: number }[] = [
  { grade: 'S', min: 0.95 },
  { grade: 'A', min: 0.85 },
  { grade: 'B', min: 0.7 },
  { grade: 'C', min: 0.55 },
  { grade: 'D', min: 0.4 },
  { grade: 'F', min: 0 },
];
