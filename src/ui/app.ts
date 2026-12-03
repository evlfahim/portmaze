import { generateMaze } from '../core/maze';
import { assignPorts } from '../core/ports';
import { createGame, moveSignal, undo, togglePause, restart, optimalPathWithPorts, type GameState } from '../core/game';
import { computerSolve } from '../core/solve';
import { scoreRun } from '../core/scoring';
import { createLocalStorageAdapter, recordRun, revertRun, loadBest, formatTime, type StorageAdapter } from '../core/storage';
import {
  ALGORITHMS, DIFFICULTY_PRESETS, MIN_SIZE, MAX_SIZE,
  loadSettings, saveSettings, normalizeSettings, settingsFromDifficulty,
  type Settings, type Difficulty,
} from '../core/settings';
import { renderToCanvas, computeLayout, type Layout } from './renderer';
import { keyToAction, tapDirection, type InputAction } from './input';

export interface AppOptions {
  storage?: StorageAdapter;
  /** Milliseconds between computer-solve moves. */
  solveIntervalMs?: number;
  /** Injectable clock for tests. */
  now?: () => number;
  /** Override settings (merged over stored settings). */
  settings?: Partial<Settings>;
  /** Called once when the game is won (after persistence). */
  onWin?: (score: import('../core/scoring').ScoreResult) => void;
}

/**
 * Single App component wiring settings + game loop + rendering + input.
 * Owns the DOM subtree it mounts into and cleans up listeners on destroy().
 */
export class App {
  private root: HTMLElement;
  private storage: StorageAdapter;
  private solveIntervalMs: number;
  private now: () => number;
  private onWin?: (score: import('../core/scoring').ScoreResult) => void;

  private canvas!: HTMLCanvasElement;
  private btnUndo!: HTMLButtonElement;
  private btnRestart!: HTMLButtonElement;
  private btnPause!: HTMLButtonElement;
  private btnHint!: HTMLButtonElement;
  private btnSolve!: HTMLButtonElement;
  private btnSettings!: HTMLButtonElement;
  private solveStatus!: HTMLSpanElement;
  private bestStatus!: HTMLSpanElement;
  private panel!: HTMLDivElement;
  private selDifficulty!: HTMLSelectElement;
  private selAlgorithm!: HTMLSelectElement;
  private inputCols!: HTMLInputElement;
  private inputRows!: HTMLInputElement;
  private inputSeed!: HTMLInputElement;
  private btnApply!: HTMLButtonElement;
  private btnClose!: HTMLButtonElement;

  private settings: Settings;
  private maze: ReturnType<typeof generateMaze>;
  private tiles: ReturnType<typeof assignPorts>;
  private state: GameState;
  private hintOn = false;
  private solving = false;
  private solveTimer: number | null = null;
  private startTime: number;
  private recordedWin = false;

  private boundKeydown = (e: KeyboardEvent) => this.onKeydown(e);
  private boundResize = () => this.draw();
  private boundPointer = (e: PointerEvent) => this.handlePointer(e.clientX, e.clientY);
  private boundBeforeUnload = () => this.stopSolve();

  constructor(root: HTMLElement, opts: AppOptions = {}) {
    this.root = root;
    this.storage = opts.storage ?? createLocalStorageAdapter();
    this.solveIntervalMs = opts.solveIntervalMs ?? 120;
    this.now = opts.now ?? (() => Date.now());
    this.onWin = opts.onWin;
    this.settings = opts.settings
      ? normalizeSettings({ ...loadSettings(this.storage), ...opts.settings })
      : loadSettings(this.storage);
    this.maze = generateMaze({ cols: this.settings.cols, rows: this.settings.rows, algorithm: this.settings.algorithm, seed: this.settings.seed });
    this.tiles = assignPorts(this.maze, this.settings.seed);
    this.state = createGame(this.maze, this.tiles);
    this.startTime = this.now();
  }

  mount(): void {
    this.root.innerHTML = `
      <div class="stage">
        <canvas id="game"></canvas>
        <div class="controls">
          <button id="btn-undo" title="Undo (Z)">Undo</button>
          <button id="btn-restart" title="Restart (R)">Restart</button>
          <button id="btn-pause" title="Pause (Space)">Pause</button>
          <button id="btn-hint" title="Hint (H)">Hint</button>
          <button id="btn-solve" title="Computer solve (C)">Solve</button>
          <button id="btn-settings" title="Settings">Settings</button>
          <span id="solve-status" class="solve-status"></span>
          <span id="best-status" class="solve-status"></span>
        </div>
        <div id="settings-panel" class="settings-panel" hidden>
          <div class="settings-row">
            <label>Difficulty
              <select id="set-difficulty">
                <option value="easy">Easy (11×11)</option>
                <option value="medium">Medium (21×21)</option>
                <option value="hard">Hard (41×41)</option>
              </select>
            </label>
            <label>Algorithm
              <select id="set-algorithm">
                ${ALGORITHMS.map((a) => `<option value="${a}">${a}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="settings-row">
            <label>Cols <input id="set-cols" type="number" min="${MIN_SIZE}" max="${MAX_SIZE}" step="2" /></label>
            <label>Rows <input id="set-rows" type="number" min="${MIN_SIZE}" max="${MAX_SIZE}" step="2" /></label>
            <label>Seed <input id="set-seed" type="number" step="1" /></label>
          </div>
          <div class="settings-row">
            <button id="set-apply">Apply</button>
            <button id="set-close">Close</button>
          </div>
        </div>
      </div>`;

    const q = <T extends HTMLElement>(id: string): T => {
      const el = this.root.querySelector(`#${id}`);
      if (!el) throw new Error(`App: missing #${id}`);
      return el as T;
    };
    this.canvas = q<HTMLCanvasElement>('game');
    this.btnUndo = q('btn-undo');
    this.btnRestart = q('btn-restart');
    this.btnPause = q('btn-pause');
    this.btnHint = q('btn-hint');
    this.btnSolve = q('btn-solve');
    this.btnSettings = q('btn-settings');
    this.solveStatus = q('solve-status');
    this.bestStatus = q('best-status');
    this.panel = q('settings-panel');
    this.selDifficulty = q('set-difficulty');
    this.selAlgorithm = q('set-algorithm');
    this.inputCols = q('set-cols');
    this.inputRows = q('set-rows');
    this.inputSeed = q('set-seed');
    this.btnApply = q('set-apply');
    this.btnClose = q('set-close');

    this.btnUndo.addEventListener('click', () => this.apply({ type: 'undo' }));
    this.btnRestart.addEventListener('click', () => this.apply({ type: 'restart' }));
    this.btnPause.addEventListener('click', () => this.apply({ type: 'pause' }));
    this.btnHint.addEventListener('click', () => this.apply({ type: 'hint' }));
    this.btnSolve.addEventListener('click', () => this.startSolve());
    this.btnSettings.addEventListener('click', () => this.togglePanel());
    this.btnApply.addEventListener('click', () => this.applySettings());
    this.btnClose.addEventListener('click', () => { this.panel.hidden = true; });
    this.selDifficulty.addEventListener('change', () => {
      const d = this.selDifficulty.value as Difficulty;
      const size = DIFFICULTY_PRESETS[d];
      this.inputCols.value = String(size);
      this.inputRows.value = String(size);
    });

    this.canvas.addEventListener('pointerdown', this.boundPointer);
    window.addEventListener('keydown', this.boundKeydown);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('beforeunload', this.boundBeforeUnload);

    this.draw();
  }

  destroy(): void {
    this.stopSolve();
    window.removeEventListener('keydown', this.boundKeydown);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('beforeunload', this.boundBeforeUnload);
    this.root.innerHTML = '';
  }

  /** Current game state (read-only snapshot for tests/hosts). */
  getState(): GameState { return this.state; }

  getSettings(): Settings { return { ...this.settings }; }

  /** Restart the current maze (fresh game, same settings). */
  restart(): void {
    this.stopSolve();
    this.state = restart(this.maze, this.tiles);
    this.hintOn = false;
    this.recordedWin = false;
    this.startTime = this.now();
    this.solveStatus.textContent = '';
    this.draw();
  }

  private layout(): Layout {
    const rect = this.canvas.getBoundingClientRect();
    return computeLayout(rect.width, rect.height, this.maze.cols, this.maze.rows);
  }

  private updateBest(): void {
    const rec = loadBest(this.storage);
    this.bestStatus.textContent = `Best: ${Math.round(rec.bestAccuracy * 100)}% · Fastest: ${formatTime(rec.fastestSolveMs)} · Won: ${rec.gamesPlayed}`;
  }

  private draw(): void {
    if (this.state.status === 'won' && !this.recordedWin) {
      this.recordedWin = true;
      const score = scoreRun(this.state);
      recordRun(this.storage, { accuracy: score.accuracy, won: true, elapsedMs: this.now() - this.startTime });
      this.onWin?.(score);
    }
    renderToCanvas(this.canvas, this.state, this.hintOn ? { hintPath: optimalPathWithPorts(this.state.maze, this.tiles) } : {});
    this.updateBest();
    this.btnPause.textContent = this.state.status === 'paused' ? 'Resume' : 'Pause';
    this.btnHint.classList.toggle('active', this.hintOn);
    this.btnUndo.disabled = this.state.history.length === 0 || this.solving;
    this.btnSolve.disabled = this.solving;
  }

  private stopSolve(): void {
    if (this.solveTimer !== null) { window.clearInterval(this.solveTimer); this.solveTimer = null; }
    this.solving = false;
  }

  private startSolve(): void {
    if (this.solving) return;
    this.stopSolve();
    this.state = restart(this.maze, this.tiles);
    this.hintOn = false;
    this.recordedWin = false;
    this.startTime = this.now();
    const res = computerSolve(this.maze, this.tiles);
    let i = 0;
    this.solving = true;
    this.btnSolve.disabled = true;
    this.solveStatus.textContent = 'Solving…';
    this.draw();
    this.solveTimer = window.setInterval(() => {
      if (i >= res.moves.length) {
        this.stopSolve();
        const score = scoreRun(this.state);
        if (res.won) {
          this.solveStatus.textContent = `Solved: ${Math.round(score.accuracy * 100)}% (${score.grade}) — ${score.correct}/${score.attempts}`;
        } else {
          const reason = res.reason === 'truncated' ? 'step bound reached'
            : res.reason === 'loop' ? 'loop detected'
            : res.reason === 'no-path' ? 'no port-valid path'
            : res.reason === 'stuck' ? 'no progress'
            : 'unknown';
          this.solveStatus.textContent = `Solve failed (${reason}): ${score.correct}/${score.attempts} correct`;
        }
        this.draw();
        return;
      }
      this.state = moveSignal(this.state, res.moves[i++]);
      this.draw();
    }, this.solveIntervalMs);
  }

  private apply(action: InputAction): void {
    switch (action.type) {
      case 'move': this.state = moveSignal(this.state, action.dir); break;
      case 'undo': {
        const wasWon = this.state.status === 'won';
        this.state = undo(this.state);
        if (wasWon) {
          // Undoing a recorded win: revert the recorded run so re-winning
          // records a fresh run exactly once.
          if (this.recordedWin) {
            revertRun(this.storage);
            this.recordedWin = false;
          }
          this.startTime = this.now();
        }
        break;
      }
      case 'restart': this.state = restart(this.maze, this.tiles); this.hintOn = false; this.recordedWin = false; this.startTime = this.now(); break;
      case 'pause': this.state = togglePause(this.state); break;
      case 'hint': this.hintOn = !this.hintOn; break;
      case 'solve': this.startSolve(); return;
    }
    this.draw();
  }

  private togglePanel(): void {
    if (this.panel.hidden) this.syncPanel();
    this.panel.hidden = !this.panel.hidden;
  }

  private syncPanel(): void {
    this.selDifficulty.value = this.settings.difficulty;
    this.selAlgorithm.value = this.settings.algorithm;
    this.inputCols.value = String(this.settings.cols);
    this.inputRows.value = String(this.settings.rows);
    this.inputSeed.value = String(this.settings.seed);
  }

  private applySettings(): void {
    const difficulty = this.selDifficulty.value as Difficulty;
    const algorithm = this.selAlgorithm.value as Settings['algorithm'];
    const cols = parseInt(this.inputCols.value, 10);
    const rows = parseInt(this.inputRows.value, 10);
    const seed = parseInt(this.inputSeed.value, 10);
    const base = settingsFromDifficulty(difficulty, algorithm, Number.isInteger(seed) ? seed : 42);
    this.settings = normalizeSettings({
      difficulty,
      algorithm,
      cols: Number.isInteger(cols) ? cols : base.cols,
      rows: Number.isInteger(rows) ? rows : base.rows,
      seed: Number.isInteger(seed) ? seed : 42,
    });
    saveSettings(this.storage, this.settings);
    this.stopSolve();
    this.maze = generateMaze({ cols: this.settings.cols, rows: this.settings.rows, algorithm: this.settings.algorithm, seed: this.settings.seed });
    this.tiles = assignPorts(this.maze, this.settings.seed);
    this.state = createGame(this.maze, this.tiles);
    this.hintOn = false;
    this.recordedWin = false;
    this.startTime = this.now();
    this.solveStatus.textContent = '';
    this.panel.hidden = true;
    this.draw();
  }

  private onKeydown(e: KeyboardEvent): void {
    if (!this.panel.hidden && e.key === 'Escape') { this.panel.hidden = true; return; }
    const action = keyToAction(e.key);
    if (!action) return;
    if (action.type === 'move' || action.type === 'pause') e.preventDefault();
    this.apply(action);
  }

  private handlePointer(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const dir = tapDirection(this.state, clientX - rect.left, clientY - rect.top, this.layout());
    if (dir) this.apply({ type: 'move', dir });
  }
}
