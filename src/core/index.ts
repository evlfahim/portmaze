/**
 * PortMaze core engine — plugin-ready, zero DOM dependencies.
 *
 * Public API:
 *  - generateMaze(opts)            — procedural maze (dfs | prim | recursive-division), seeded
 *  - assignPorts(maze, seed)       — deterministic entry/exit ports per cell
 *  - validatePort(tile, incoming)  — is the tile walkable from this side?
 *  - createGame / moveSignal / undo / togglePause / restart / optimalPath
 *  - computerSolve(maze, tiles)    — BFS-based auto-play
 *  - scoreRun(state)               — accuracy + grade
 *  - loadSettings / saveSettings   — settings persistence (injected storage)
 *  - loadBest / saveBest / recordRun / formatTime — best-record persistence
 *
 * Usage (ES module):
 *   import { generateMaze, assignPorts, createGame, moveSignal, scoreRun } from 'portmaze/core';
 */

export { createRng, randInt, pick, shuffle, type Rng } from './rng';

export {
  generateMaze,
  isCell,
  cellAt,
  neighborsOf,
  isConnected,
  bfsPath,
  type Algorithm,
  type Cell,
  type Maze,
  type GenerateOptions,
} from './maze';

export {
  DIRECTIONS,
  OPPOSITE,
  validatePort,
  exitDirection,
  exitAllows,
  openSides,
  assignPorts,
  tileAt,
  type Direction,
  type PortTile,
} from './ports';

export {
  createGame,
  moveSignal,
  undo,
  togglePause,
  restart,
  optimalPath,
  optimalPathWithPorts,
  tileAt as gameTileAt,
  type GameState,
  type GameStatus,
} from './game';

export {
  accuracy,
  gradeFor,
  scoreRun,
  GRADE_THRESHOLDS,
  type Grade,
  type ScoreResult,
} from './scoring';

export { computerSolve, type SolveResult } from './solve';

export {
  MIN_SIZE,
  MAX_SIZE,
  ALGORITHMS,
  DIFFICULTY_PRESETS,
  DEFAULT_SETTINGS,
  clampOdd,
  difficultyForSize,
  settingsFromDifficulty,
  normalizeSettings,
  settingsLabel,
  SETTINGS_KEY,
  loadSettings,
  saveSettings,
  type Difficulty,
  type Settings,
  type SettingsStorage,
} from './settings';

export {
  BEST_KEY,
  EMPTY_RECORD,
  createMemoryAdapter,
  createLocalStorageAdapter,
  loadBest,
  saveBest,
  recordRun,
  revertRun,
  formatTime,
  type StorageAdapter,
  type BestRecord,
  type RunResult,
} from './storage';
