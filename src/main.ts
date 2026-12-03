import { generateMaze } from './core/maze';
import { assignPorts } from './core/ports';
import { createGame, moveSignal, undo, togglePause, restart, optimalPath, type GameState } from './core/game';
import { computerSolve } from './core/solve';
import { scoreRun } from './core/scoring';
import { createLocalStorageAdapter, recordRun, loadBest, formatTime } from './core/storage';
import {
  DEFAULT_SETTINGS, ALGORITHMS, DIFFICULTY_PRESETS, MIN_SIZE, MAX_SIZE,
  loadSettings, saveSettings, normalizeSettings, settingsFromDifficulty,
  type Settings, type Difficulty,
} from './core/settings';
import { renderToCanvas, computeLayout, type Layout } from './ui/renderer';
import { keyToAction, tapDirection, type InputAction } from './ui/input';

const app = document.getElementById('app');
if (app) {
  app.innerHTML = `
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
              <option value="dfs">DFS</option>
              <option value="prim">Prim</option>
              <option value="recursive-division">Recursive Division</option>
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

  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  const btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  const btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  const btnSolve = document.getElementById('btn-solve') as HTMLButtonElement;
  const btnSettings = document.getElementById('btn-settings') as HTMLButtonElement;
  const solveStatus = document.getElementById('solve-status') as HTMLSpanElement;
  const bestStatus = document.getElementById('best-status') as HTMLSpanElement;
  const panel = document.getElementById('settings-panel') as HTMLDivElement;
  const selDifficulty = document.getElementById('set-difficulty') as HTMLSelectElement;
  const selAlgorithm = document.getElementById('set-algorithm') as HTMLSelectElement;
  const inputCols = document.getElementById('set-cols') as HTMLInputElement;
  const inputRows = document.getElementById('set-rows') as HTMLInputElement;
  const inputSeed = document.getElementById('set-seed') as HTMLInputElement;
  const btnApply = document.getElementById('set-apply') as HTMLButtonElement;
  const btnClose = document.getElementById('set-close') as HTMLButtonElement;

  const storage = createLocalStorageAdapter();
  let settings: Settings = loadSettings(storage);
  let maze = generateMaze({ cols: settings.cols, rows: settings.rows, algorithm: settings.algorithm, seed: settings.seed });
  let tiles = assignPorts(maze, settings.seed);
  let state: GameState = createGame(maze, tiles);
  let hintOn = false;
  let solving = false;
  let solveTimer: number | null = null;
  let startTime = Date.now();
  let recordedWin = false;

  const layout = (): Layout => {
    const rect = canvas.getBoundingClientRect();
    return computeLayout(rect.width, rect.height, maze.cols, maze.rows);
  };

  const updateBest = () => {
    const rec = loadBest(storage);
    bestStatus.textContent = `Best: ${Math.round(rec.bestAccuracy * 100)}% · Fastest: ${formatTime(rec.fastestSolveMs)} · Won: ${rec.gamesPlayed}`;
  };

  const draw = () => {
    if (state.status === 'won' && !recordedWin) {
      recordedWin = true;
      const score = scoreRun(state);
      recordRun(storage, { accuracy: score.accuracy, won: true, elapsedMs: Date.now() - startTime });
    }
    renderToCanvas(canvas, state, hintOn ? { hintPath: optimalPath(state.maze) } : {});
    updateBest();
    btnPause.textContent = state.status === 'paused' ? 'Resume' : 'Pause';
    btnHint.classList.toggle('active', hintOn);
    btnUndo.disabled = state.history.length === 0 || solving;
    btnSolve.disabled = solving;
  };

  const stopSolve = () => {
    if (solveTimer !== null) { window.clearInterval(solveTimer); solveTimer = null; }
    solving = false;
  };

  const startSolve = () => {
    if (solving) return;
    stopSolve();
    state = restart(maze, tiles);
    hintOn = false;
    recordedWin = false;
    startTime = Date.now();
    const res = computerSolve(maze, tiles);
    let i = 0;
    solving = true;
    btnSolve.disabled = true;
    solveStatus.textContent = 'Solving…';
    draw();
    solveTimer = window.setInterval(() => {
      if (i >= res.moves.length) {
        stopSolve();
        const score = scoreRun(state);
        solveStatus.textContent = `Solved: ${Math.round(score.accuracy * 100)}% (${score.grade}) — ${score.correct}/${score.attempts}`;
        draw();
        return;
      }
      state = moveSignal(state, res.moves[i++]);
      draw();
    }, 120);
  };

  const apply = (action: InputAction) => {
    switch (action.type) {
      case 'move': state = moveSignal(state, action.dir); break;
      case 'undo': state = undo(state); recordedWin = false; break;
      case 'restart': state = restart(maze, tiles); hintOn = false; recordedWin = false; startTime = Date.now(); break;
      case 'pause': state = togglePause(state); break;
      case 'hint': hintOn = !hintOn; break;
      case 'solve': startSolve(); return;
    }
    draw();
  };

  const syncPanel = () => {
    selDifficulty.value = settings.difficulty;
    selAlgorithm.value = settings.algorithm;
    inputCols.value = String(settings.cols);
    inputRows.value = String(settings.rows);
    inputSeed.value = String(settings.seed);
  };

  const applySettings = () => {
    const difficulty = selDifficulty.value as Difficulty;
    const algorithm = selAlgorithm.value as Settings['algorithm'];
    const cols = parseInt(inputCols.value, 10);
    const rows = parseInt(inputRows.value, 10);
    const seed = parseInt(inputSeed.value, 10);
    const base = settingsFromDifficulty(difficulty, algorithm, Number.isInteger(seed) ? seed : 42);
    const next = normalizeSettings({
      difficulty,
      algorithm,
      cols: Number.isInteger(cols) ? cols : base.cols,
      rows: Number.isInteger(rows) ? rows : base.rows,
      seed: Number.isInteger(seed) ? seed : 42,
    });
    settings = next;
    saveSettings(storage, settings);
    stopSolve();
    maze = generateMaze({ cols: settings.cols, rows: settings.rows, algorithm: settings.algorithm, seed: settings.seed });
    tiles = assignPorts(maze, settings.seed);
    state = createGame(maze, tiles);
    hintOn = false;
    recordedWin = false;
    startTime = Date.now();
    solveStatus.textContent = '';
    panel.hidden = true;
    draw();
  };

  selDifficulty.addEventListener('change', () => {
    const d = selDifficulty.value as Difficulty;
    const size = DIFFICULTY_PRESETS[d];
    inputCols.value = String(size);
    inputRows.value = String(size);
  });
  btnApply.addEventListener('click', applySettings);
  btnClose.addEventListener('click', () => { panel.hidden = true; });
  btnSettings.addEventListener('click', () => { syncPanel(); panel.hidden = !panel.hidden; });

  window.addEventListener('keydown', (e) => {
    if (panel.hidden === false && (e.key === 'Escape')) { panel.hidden = true; return; }
    const action = keyToAction(e.key);
    if (!action) return;
    if (action.type === 'move' || action.type === 'pause') e.preventDefault();
    apply(action);
  });

  const handlePointer = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const dir = tapDirection(state, px, py, layout());
    if (dir) apply({ type: 'move', dir });
  };
  canvas.addEventListener('pointerdown', (e) => handlePointer(e.clientX, e.clientY));

  btnUndo.addEventListener('click', () => apply({ type: 'undo' }));
  btnRestart.addEventListener('click', () => apply({ type: 'restart' }));
  btnPause.addEventListener('click', () => apply({ type: 'pause' }));
  btnHint.addEventListener('click', () => apply({ type: 'hint' }));
  btnSolve.addEventListener('click', () => startSolve());

  window.addEventListener('resize', draw);
  window.addEventListener('beforeunload', stopSolve);
  draw();
}
